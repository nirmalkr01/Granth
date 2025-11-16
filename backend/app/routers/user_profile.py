from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from typing import Optional
from app.config import db
from app.routers.auth import get_user_from_token_or_cookie
import logging

router = APIRouter()
logger = logging.getLogger(__name__)

class InstructionPair(BaseModel):
    id: Optional[str] = None
    instruction: str
    response: str

@router.get("/profile/custom-instructions", response_model=list[InstructionPair])
async def get_custom_instructions(user: dict = Depends(get_user_from_token_or_cookie)):
    user_id = user['uid']
    try:
        instructions_ref = db.collection('users').document(user_id).collection('custom_instructions')
        instructions = []
        for doc in instructions_ref.stream():
            instruction_data = doc.to_dict()
            instruction_data['id'] = doc.id
            instructions.append(instruction_data)
        return instructions
    except Exception as e:
        logger.error(f"Error fetching custom instructions for user {user_id}: {e}")
        raise HTTPException(status_code=500, detail="Could not fetch custom instructions.")

@router.post("/profile/custom-instructions", response_model=InstructionPair)
async def create_custom_instruction(instruction: InstructionPair, user: dict = Depends(get_user_from_token_or_cookie)):
    user_id = user['uid']
    try:
        instructions_ref = db.collection('users').document(user_id).collection('custom_instructions')
        # Pydantic model_dump is the new way instead of dict()
        data = instruction.model_dump(exclude={'id'})
        _, new_doc_ref = instructions_ref.add(data)
        instruction.id = new_doc_ref.id
        return instruction
    except Exception as e:
        logger.error(f"Error creating custom instruction for user {user_id}: {e}")
        raise HTTPException(status_code=500, detail="Could not create custom instruction.")

@router.put("/profile/custom-instructions/{instruction_id}", response_model=InstructionPair)
async def update_custom_instruction(instruction_id: str, instruction: InstructionPair, user: dict = Depends(get_user_from_token_or_cookie)):
    user_id = user['uid']
    try:
        instruction_ref = db.collection('users').document(user_id).collection('custom_instructions').document(instruction_id)
        data = instruction.model_dump(exclude={'id'})
        instruction_ref.set(data)
        instruction.id = instruction_id
        return instruction
    except Exception as e:
        logger.error(f"Error updating custom instruction {instruction_id} for user {user_id}: {e}")
        raise HTTPException(status_code=500, detail="Could not update custom instruction.")

@router.delete("/profile/custom-instructions/{instruction_id}", status_code=204)
async def delete_custom_instruction(instruction_id: str, user: dict = Depends(get_user_from_token_or_cookie)):
    user_id = user['uid']
    try:
        instruction_ref = db.collection('users').document(user_id).collection('custom_instructions').document(instruction_id)
        instruction_ref.delete()
        return {}
    except Exception as e:
        logger.error(f"Error deleting custom instruction {instruction_id} for user {user_id}: {e}")
        raise HTTPException(status_code=500, detail="Could not delete custom instruction.")