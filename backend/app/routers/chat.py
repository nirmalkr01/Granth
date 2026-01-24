import os
import json
import asyncio
from fastapi import APIRouter, Depends, HTTPException, Form, UploadFile, File, Request
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from firebase_admin import firestore
from app.config import db
from app.routers.auth import get_user_from_token_or_cookie
import logging
from groq import Groq
from datetime import datetime
from typing import Optional
from app.services.vision_analyzer import analyze_file
from app.services.search_tool import search_the_web
import boto3
from botocore.exceptions import ClientError
import uuid

router = APIRouter()
logger = logging.getLogger(__name__)

# ==========================================================
# Utility: Retrieve full message branch for navigation
# ==========================================================
def _get_full_branch_from_leaf(messages_collection_ref, leaf_message_id):
    messages = []
    current_message_id = leaf_message_id
    while current_message_id:
        msg_doc = messages_collection_ref.document(current_message_id).get()
        if not msg_doc.exists:
            break
        msg_data = msg_doc.to_dict()
        msg_data["id"] = msg_doc.id
        parent_id = msg_data.get("parentId")

        siblings_query = messages_collection_ref.where("parentId", "==", parent_id).stream()
        sibling_data_list = [
            {"id": s.id, "timestamp": s.to_dict().get("timestamp", datetime.min)} for s in siblings_query
        ]
        sibling_data_list.sort(key=lambda x: x["timestamp"])
        siblings = [s["id"] for s in sibling_data_list]

        if len(siblings) > 1:
            msg_data["branchInfo"] = {
                "siblingIds": siblings,
                "currentIndex": siblings.index(msg_doc.id),
            }

        messages.append(msg_data)
        current_message_id = parent_id
    
    messages.reverse()
    return messages


# ==========================================================
# Groq client initialization
# ==========================================================
try:
    groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
    logger.info("Groq client initialized successfully.")
except Exception as e:
    logger.error(f"Failed to initialize Groq client: {e}")
    groq_client = None


# ==========================================================
# Request Schemas
# ==========================================================
class ChatRequest(BaseModel):
    message: str
    chatId: Optional[str] = None


class BranchRequest(BaseModel):
    chatId: str
    messageIdToEdit: str
    newText: str


class NavigateRequest(BaseModel):
    chatId: str
    targetMessageId: str


# ==========================================================
# /chat  — Main streaming endpoint
# ==========================================================
@router.post("/chat")
async def chat(fastapi_request: Request, request: ChatRequest, user: dict = Depends(get_user_from_token_or_cookie)):
    if not groq_client:
        raise HTTPException(status_code=500, detail="Groq client not initialized.")

    tools = [
        {
            "type": "function",
            "function": {
                "name": "search_the_web",
                "description": "Get real-time or recent information from the web.",
                "parameters": {
                    "type": "object",
                    "properties": {"query": {"type": "string"}},
                    "required": ["query"],
                },
            },
        }
    ]

    async def stream_generator():
        user_id = user["uid"]
        chat_id = request.chatId
        user_message_text = request.message
        full_ai_response = ""
        is_cancelled = False

        try:
            user_doc = db.collection("users").document(user_id).get()
            custom_instructions = user_doc.to_dict().get("instructions", {}) if user_doc.exists else {}

            system_prompt_parts = ["You are a helpful assistant named Granth."]
            if custom_instructions.get("about_user"):
                system_prompt_parts.append(f"User Info: {custom_instructions['about_user']}")
            if custom_instructions.get("how_to_respond"):
                system_prompt_parts.append(f"Response Style: {custom_instructions['how_to_respond']}")

            system_prompt = "\n\n".join(system_prompt_parts)

            # create or append chat
            if not chat_id:
                chat_ref = db.collection("users").document(user_id).collection("chats").document()
                chat_id = chat_ref.id
                messages_collection_ref = chat_ref.collection("messages")
                _, user_message_ref = messages_collection_ref.add({
                    "role": "user",
                    "text": user_message_text,
                    "timestamp": firestore.SERVER_TIMESTAMP,
                    "parentId": None
                })
                leaf_message_id = user_message_ref.id
                chat_ref.set({
                    "title": user_message_text[:50],
                    "createdAt": firestore.SERVER_TIMESTAMP,
                    "leafMessageId": leaf_message_id
                })
            else:
                chat_ref = db.collection("users").document(user_id).collection("chats").document(chat_id)
                messages_collection_ref = chat_ref.collection("messages")
                chat_doc = chat_ref.get()
                leaf_message_id = chat_doc.to_dict().get("leafMessageId")
                _, user_message_ref = messages_collection_ref.add({
                    "role": "user",
                    "text": user_message_text,
                    "timestamp": firestore.SERVER_TIMESTAMP,
                    "parentId": leaf_message_id
                })
                leaf_message_id = user_message_ref.id

            metadata = {"chatId": chat_id, "userMessageId": leaf_message_id, "tool_used": None}

            # --- Prepare context
            history_for_ai = [{"role": "system", "content": system_prompt}]
            current_message_id = leaf_message_id
            while current_message_id:
                msg_doc = messages_collection_ref.document(current_message_id).get()
                if not msg_doc.exists:
                    break
                msg_data = msg_doc.to_dict()
                api_role = "assistant" if msg_data["role"] == "ai" else msg_data["role"]
                history_for_ai.append({"role": api_role, "content": msg_data["text"]})
                current_message_id = msg_data.get("parentId")
            history_for_ai.reverse()

            decision_messages = [{"role": "system", "content": system_prompt}, {"role": "user", "content": user_message_text}]
            decision_response = groq_client.chat.completions.create(
                messages=decision_messages,
                model="openai/gpt-oss-120b",
                tools=tools,
                tool_choice="auto"
            )
            decision_message = decision_response.choices[0].message
            final_messages_for_stream = history_for_ai

            # --- Handle search
            tool_call = decision_message.tool_calls
            if tool_call:
                function_name = tool_call[0].function.name
                if function_name == "search_the_web":
                    query = json.loads(tool_call[0].function.arguments).get("query")
                    metadata["tool_used"] = "search"
                    yield f"--metadata--{json.dumps(metadata)}\n"
                    yield f"Searching the web for: '{query}'\n\n"
                    search_results = await search_the_web(query)
                    final_messages_for_stream = [
                        {"role": "system", "content": system_prompt},
                        {"role": "user", "content": f"Use these results to answer:\n{search_results}\nQuestion: {user_message_text}"}
                    ]
            else:
                yield f"--metadata--{json.dumps(metadata)}\n"

            # --- Stream AI response
            stream = groq_client.chat.completions.create(
                messages=final_messages_for_stream,
                model="openai/gpt-oss-120b",
                stream=True
            )

            buffer = ""
            last_line = ""
            seen_lines = set()

            for chunk in stream:
                if await fastapi_request.is_disconnected():
                    logger.info("Client disconnected, stopping stream.")
                    is_cancelled = True
                    break

                delta = chunk.choices[0].delta
                content = getattr(delta, "content", None)
                if not content:
                    continue

                buffer += content
                if "\n" in buffer:
                    parts = buffer.split("\n")
                    buffer = parts[-1]
                    for line in parts[:-1]:
                        clean_line = line.strip()
                        if not clean_line or clean_line == last_line or clean_line in seen_lines:
                            continue
                        if clean_line.count("**") > 4:
                            clean_line = "**" + clean_line.replace("**", "").strip() + "**"
                        last_line = clean_line
                        seen_lines.add(clean_line)
                        yield clean_line + "\n"
                        full_ai_response += clean_line + "\n"

            if buffer.strip() and buffer.strip() not in seen_lines:
                yield buffer.strip()
                full_ai_response += buffer.strip()

            if not is_cancelled and full_ai_response.strip():
                clean_response = "\n".join(dict.fromkeys(full_ai_response.splitlines()))
                ai_message_data = {
                    "role": "ai",
                    "text": clean_response,
                    "timestamp": firestore.SERVER_TIMESTAMP,
                    "parentId": leaf_message_id
                }
                _, ai_message_ref = messages_collection_ref.add(ai_message_data)
                chat_ref.update({"leafMessageId": ai_message_ref.id})

        except Exception as e:
            logger.error(f"Error in chat stream for user {user_id}: {e}", exc_info=True)
            yield "Sorry, an error occurred during streaming."

    return StreamingResponse(stream_generator(), media_type="text/event-stream")


# ==========================================================
# Helpers — Backblaze S3 client and presigned URL
# ==========================================================
def _b2_s3_client():
    endpoint = os.getenv("B2_ENDPOINT_URL")
    key_id = os.getenv("B2_KEY_ID")
    app_key = os.getenv("B2_APPLICATION_KEY")
    if not endpoint or not key_id or not app_key:
        raise RuntimeError("Backblaze B2 configuration is missing (B2_ENDPOINT_URL / B2_KEY_ID / B2_APPLICATION_KEY).")
    return boto3.client(
        "s3",
        endpoint_url=endpoint,
        aws_access_key_id=key_id,
        aws_secret_access_key=app_key,
    )

def _presign_get_url(s3_client, bucket: str, key: str, expires_seconds: int = 7 * 24 * 3600) -> str:
    """Generate a presigned GET URL for private bucket access."""
    return s3_client.generate_presigned_url(
        ClientMethod="get_object",
        Params={"Bucket": bucket, "Key": key},
        ExpiresIn=expires_seconds,
    )


# ==========================================================
# /chat/upload  — File upload chat (Backblaze B2 Integrated)
# ==========================================================
@router.post("/chat/upload")
async def chat_with_upload(
    user: dict = Depends(get_user_from_token_or_cookie),
    file: UploadFile = File(...),
    message: str = Form(...),
    chatId: Optional[str] = Form(None),
):
    if not groq_client:
        raise HTTPException(status_code=500, detail="Groq client not initialized.")

    user_id = user["uid"]

    try:
        # Initialize Backblaze client
        s3_client = boto3.client(
            's3',
            endpoint_url=os.getenv("B2_ENDPOINT_URL"),
            aws_access_key_id=os.getenv("B2_KEY_ID"),
            aws_secret_access_key=os.getenv("B2_APPLICATION_KEY"),
        )
        bucket_name = os.getenv("B2_BUCKET_NAME")

        # Read and upload file
        file_content = await file.read()
        unique_filename = f"{uuid.uuid4()}_{file.filename}"
        object_key = f"{user_id}/{unique_filename}"

        s3_client.put_object(
            Bucket=bucket_name,
            Key=object_key,
            Body=file_content,
            ContentType=file.content_type,
        )

        # ✅ Store file URL in Firestore but do NOT format message text
        # Generate a 7-day pre-signed URL for private access
        file_url = s3_client.generate_presigned_url(
            ClientMethod="get_object",
            Params={"Bucket": bucket_name, "Key": object_key},
            ExpiresIn=7 * 24 * 3600  # valid for 7 days
        )


        # For AI processing only — not stored
        analysis_result = analyze_file(file_content, file.filename)
        ai_input_message = (
            f"User uploaded '{file.filename}' with this content:\n"
            f"--- START FILE CONTENT ---\n{analysis_result}\n--- END FILE CONTENT ---\n\n"
            f"User's question: {message}"
        )

        # Firestore message setup
        chat_ref = db.collection("users").document(user_id).collection("chats").document()
        if not chatId:
            chatId = chat_ref.id
            messages_ref = chat_ref.collection("messages")
            user_message = {
                "role": "user",
                "text": message,  # ✅ keep exact user query
                "fileName": file.filename,
                "fileUrl": file_url,
                "timestamp": firestore.SERVER_TIMESTAMP,
                "parentId": None,
            }
            _, user_message_ref = messages_ref.add(user_message)
            leaf_message_id = user_message_ref.id
            chat_ref.set({
                "title": message[:50],
                "createdAt": firestore.SERVER_TIMESTAMP,
                "leafMessageId": leaf_message_id
            })
        else:
            chat_ref = db.collection("users").document(user_id).collection("chats").document(chatId)
            messages_ref = chat_ref.collection("messages")
            chat_doc = chat_ref.get()
            leaf_message_id = chat_doc.to_dict().get("leafMessageId")
            user_message = {
                "role": "user",
                "text": message,  # ✅ same here
                "fileName": file.filename,
                "fileUrl": file_url,
                "timestamp": firestore.SERVER_TIMESTAMP,
                "parentId": leaf_message_id,
            }
            _, user_message_ref = messages_ref.add(user_message)
            leaf_message_id = user_message_ref.id

        # Create AI message (use file analysis + user question)
        history_for_ai = [{"role": "user", "content": ai_input_message}]
        chat_completion = groq_client.chat.completions.create(
            messages=history_for_ai,
            model="openai/gpt-oss-120b"
        )

        ai_text = chat_completion.choices[0].message.content
        ai_message = {
            "role": "ai",
            "text": ai_text,
            "timestamp": firestore.SERVER_TIMESTAMP,
            "parentId": leaf_message_id,
        }
        _, ai_message_ref = messages_ref.add(ai_message)
        chat_ref.update({"leafMessageId": ai_message_ref.id})

        return {
            "response": ai_text,
            "chatId": chatId,
            "userMessageId": leaf_message_id,
            "aiMessageId": ai_message_ref.id,
            "fileUrl": file_url,
        }

    except Exception as e:
        logger.error(f"Upload failed: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================================
# /chat/branch  — Regenerate response from earlier message
# ==========================================================
@router.post("/chat/branch")
async def branch_conversation(request: BranchRequest, user: dict = Depends(get_user_from_token_or_cookie)):
    if not groq_client:
        raise HTTPException(status_code=500, detail="Groq client not initialized.")
    user_id = user["uid"]

    try:
        chat_ref = db.collection("users").document(user_id).collection("chats").document(request.chatId)
        messages_collection_ref = chat_ref.collection("messages")
        original_message_doc = messages_collection_ref.document(request.messageIdToEdit).get()
        if not original_message_doc.exists:
            raise HTTPException(status_code=404, detail="Message not found")

        common_ancestor_id = original_message_doc.to_dict().get("parentId")
        new_user_message_data = {
            "role": "user",
            "text": request.newText,
            "timestamp": firestore.SERVER_TIMESTAMP,
            "parentId": common_ancestor_id,
        }
        _, new_user_message_ref = messages_collection_ref.add(new_user_message_data)
        leaf_message_id = new_user_message_ref.id

        history_for_ai = []
        current_message_id = leaf_message_id
        while current_message_id:
            msg_doc = messages_collection_ref.document(current_message_id).get()
            if not msg_doc.exists:
                break
            msg_data = msg_doc.to_dict()
            api_role = "assistant" if msg_data["role"] == "ai" else msg_data["role"]
            history_for_ai.append({"role": api_role, "content": msg_data["text"]})
            current_message_id = msg_data.get("parentId")

        history_for_ai.reverse()
        chat_completion = groq_client.chat.completions.create(messages=history_for_ai, model="openai/gpt-oss-120b")
        ai_message_text = chat_completion.choices[0].message.content
        ai_message_data = {
            "role": "ai",
            "text": ai_message_text,
            "timestamp": firestore.SERVER_TIMESTAMP,
            "parentId": leaf_message_id,
        }
        _, ai_message_ref = messages_collection_ref.add(ai_message_data)
        chat_ref.update({"leafMessageId": ai_message_ref.id})

        return _get_full_branch_from_leaf(messages_collection_ref, ai_message_ref.id)

    except Exception as e:
        logger.error(f"Error in branch endpoint for user {user_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))


# ==========================================================
# /chat/navigate  — Switch between chat versions
# ==========================================================
@router.post("/chat/navigate")
async def navigate_branch(request: NavigateRequest, user: dict = Depends(get_user_from_token_or_cookie)):
    user_id = user["uid"]

    try:
        chat_ref = db.collection("users").document(user_id).collection("chats").document(request.chatId)
        messages_collection_ref = chat_ref.collection("messages")

        def find_leaf_node(start_node_id):
            current_id = start_node_id
            while True:
                children_query = messages_collection_ref.where("parentId", "==", current_id).limit(1).stream()
                children = list(children_query)
                if not children:
                    return current_id
                current_id = children[0].id

        new_leaf_id = find_leaf_node(request.targetMessageId)
        chat_ref.update({"leafMessageId": new_leaf_id})
        return _get_full_branch_from_leaf(messages_collection_ref, new_leaf_id)

    except Exception as e:
        logger.error(f"Error in navigate endpoint for user {user_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))
