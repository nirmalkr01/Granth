from fastapi import APIRouter, Depends, HTTPException
from firebase_admin import firestore
from app.config import db
from app.routers.auth import get_user_from_token_or_cookie
# --- CHANGE: Import the new helper function ---
from app.routers.chat import _get_full_branch_from_leaf
import logging

router = APIRouter()
logger = logging.getLogger(__name__)

@router.get("/chats")
async def get_chat_history(user: dict = Depends(get_user_from_token_or_cookie)):
    # ... This function is unchanged ...
    try:
        user_id = user['uid']
        chats_ref = db.collection('users').document(user_id).collection('chats').order_by('createdAt', direction=firestore.Query.DESCENDING).stream()
        history = []
        for chat in chats_ref:
            chat_data = chat.to_dict()
            history.append({ "id": chat.id, "title": chat_data.get("title", "New Chat"), "createdAt": chat_data.get("createdAt") })
        return history
    except Exception as e:
        logger.error(f"Error fetching chat history for user {user.get('uid', 'unknown')}: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/chats/{chat_id}")
async def get_chat_messages(chat_id: str, user: dict = Depends(get_user_from_token_or_cookie)):
    try:
        user_id = user['uid']
        chat_ref = db.collection('users').document(user_id).collection('chats').document(chat_id)
        messages_collection_ref = chat_ref.collection('messages')

        chat_doc = chat_ref.get()
        if not chat_doc.exists:
            raise HTTPException(status_code=404, detail="Chat not found")
        
        leaf_message_id = chat_doc.to_dict().get('leafMessageId')
        if not leaf_message_id:
            return []

        # --- CHANGE: Use the new helper function for consistency ---
        return _get_full_branch_from_leaf(messages_collection_ref, leaf_message_id)

    except Exception as e:
        logger.error(f"Error fetching messages for chat {chat_id}: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@router.delete("/chats/{chat_id}")
async def delete_chat(chat_id: str, user: dict = Depends(get_user_from_token_or_cookie)):
    # ... This function is unchanged ...
    try:
        user_id = user['uid']
        chat_ref = db.collection('users').document(user_id).collection('chats').document(chat_id)
        messages_docs = chat_ref.collection('messages').stream()
        for doc in messages_docs:
            doc.reference.delete()
        chat_ref.delete()
        return {"message": "Chat deleted successfully"}
    except Exception as e:
        logger.error(f"Error deleting chat {chat_id}: {e}")
        raise HTTPException(status_code=500, detail=str(e))