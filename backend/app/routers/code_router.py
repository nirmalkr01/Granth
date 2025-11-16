import os
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.routers.auth import get_user_from_token_or_cookie
import logging
from groq import Groq
import re
import httpx
import time

router = APIRouter()
logger = logging.getLogger(__name__)

try:
    groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
except Exception as e:
    logger.error(f"Failed to initialize Groq client for code_router: {e}")
    groq_client = None

# Judge0 API Configuration
RAPIDAPI_KEY = os.getenv("RAPIDAPI_KEY")
RAPIDAPI_HOST = os.getenv("RAPIDAPI_HOST")
JUDGE0_URL = f"https://{RAPIDAPI_HOST}"


class CodeConversionRequest(BaseModel):
    full_markdown_content: str
    target_language: str

# --- CHANGE 1: Add stdin to the code execution request model ---
class CodeExecutionRequest(BaseModel):
    source_code: str
    language: str
    stdin: str | None = None # Standard input is optional


@router.post("/code/convert")
async def convert_code(request: CodeConversionRequest, user: dict = Depends(get_user_from_token_or_cookie)):
    if not groq_client:
        raise HTTPException(status_code=500, detail="Groq client is not initialized.")

    try:
        prompt = (
            f"Analyze the following text. Identify the code snippet(s) within it and convert ONLY the code snippet(s) to {request.target_language}. "
            f"Keep the surrounding text, explanations, and structure the same, but adjust them if necessary to be relevant to the newly converted {request.target_language} code. "
            f"Preserve the original markdown formatting. Here is the text:\n\n"
            f"{request.full_markdown_content}"
        )
        messages_for_groq = [{"role": "user", "content": prompt}]

        chat_completion = groq_client.chat.completions.create(
            messages=messages_for_groq,
            model="openai/gpt-oss-120b",
        )
        
        updated_markdown = chat_completion.choices[0].message.content
        return {"converted_markdown": updated_markdown}
    except Exception as e:
        logger.error(f"Error in code conversion endpoint: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/code/run")
async def run_code(request: CodeExecutionRequest, user: dict = Depends(get_user_from_token_or_cookie)):
    if not RAPIDAPI_KEY or not RAPIDAPI_HOST:
        raise HTTPException(status_code=500, detail="Code execution service is not configured in the backend.")

    language_map = {
        "python": 71, "javascript": 63, "java": 62, "c++": 54,
        "typescript": 74, "html": 100, "css": 101, "sql": 82
    }
    language_id = language_map.get(request.language.lower())
    if not language_id:
        raise HTTPException(status_code=400, detail=f"Language '{request.language}' is not supported for execution.")

    headers = {
        "X-RapidAPI-Key": RAPIDAPI_KEY,
        "X-RapidAPI-Host": RAPIDAPI_HOST,
        "Content-Type": "application/json"
    }
    
    payload = {
        "source_code": request.source_code,
        "language_id": language_id,
        # --- CHANGE 2: Pass the stdin to the Judge0 API ---
        "stdin": request.stdin
    }

    async with httpx.AsyncClient() as client:
        try:
            submission_response = await client.post(
                f"{JUDGE0_URL}/submissions?base64_encoded=false&wait=false",
                headers=headers, json=payload, timeout=30
            )
            submission_response.raise_for_status()
            token = submission_response.json().get("token")
            if not token:
                raise HTTPException(status_code=500, detail="Failed to get submission token from execution service.")

            output = None
            for _ in range(10): # Poll for up to 10 seconds
                time.sleep(1) 
                result_response = await client.get(
                    f"{JUDGE0_URL}/submissions/{token}?base64_encoded=false",
                    headers=headers, timeout=30
                )
                result_response.raise_for_status()
                result_data = result_response.json()
                
                status_id = result_data.get("status", {}).get("id")
                if status_id is not None and status_id > 2: # Statuses 1=In Queue, 2=Processing
                    stdout = result_data.get('stdout')
                    stderr = result_data.get('stderr')
                    compile_output = result_data.get('compile_output')
                    message = result_data.get('message')
                    status_description = result_data.get('status', {}).get('description', '')
                    
                    output = stdout or stderr or compile_output or message or status_description
                    break
            
            if output is None:
                output = "Execution timed out after 10 seconds."

            return {"output": output}

        except httpx.HTTPStatusError as e:
            logger.error(f"HTTP error calling Judge0: {e.response.text}")
            raise HTTPException(status_code=500, detail=f"Error from execution service: {e.response.text}")
        except Exception as e:
            logger.error(f"Error in run_code endpoint: {e}", exc_info=True)
            raise HTTPException(status_code=500, detail=str(e))