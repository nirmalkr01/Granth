import os
import secrets
from fastapi import APIRouter, Depends, HTTPException, status, Response, Request
from pydantic import BaseModel
from firebase_admin import auth as firebase_auth, firestore
from app.config import db
import logging
from datetime import timedelta, datetime, timezone

router = APIRouter()
logger = logging.getLogger(__name__)

class SessionLoginRequest(BaseModel):
    id_token: str

async def get_current_user_from_cookie(request: Request) -> dict:
    session_cookie = request.cookies.get("session")
    if not session_cookie:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session cookie not found.")
    try:
        decoded_claims = firebase_auth.verify_session_cookie(session_cookie, check_revoked=True)
        return decoded_claims
    except Exception as e:
        logger.warning(f"Cookie verification failed: {str(e)}")
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid or expired session cookie.")

async def get_user_from_token_or_cookie(request: Request) -> dict:
    auth_header = request.headers.get("Authorization")
    user_id_header = request.headers.get("X-User-ID")

    if auth_header and auth_header.startswith("Bearer ") and user_id_header:
        token = auth_header.split("Bearer ")[1]
        uid = user_id_header
        
        try:
            # THIS IS THE FIX: Direct document get() instead of a query()
            # This is strongly consistent and avoids the race condition.
            user_ref = db.collection('users').document(uid)
            user_doc = user_ref.get()

            if not user_doc.exists:
                raise HTTPException(status_code=401, detail="User not found for one-time token validation.")
            
            token_data = user_doc.to_dict().get('oneTimeToken', {})
            
            # Verify the token from the header matches the one in the database
            if not token_data or token_data.get("token") != token:
                raise HTTPException(status_code=401, detail="Invalid or already used one-time token.")

            # Atomically delete the token
            user_ref.update({'oneTimeToken': firestore.DELETE_FIELD})
            
            if 'expires' not in token_data:
                raise HTTPException(status_code=401, detail="Malformed token data.")
            
            if datetime.now(timezone.utc) > token_data.get('expires'):
                raise HTTPException(status_code=401, detail="Expired one-time token.")
            
            user = firebase_auth.get_user(uid)
            return {"uid": user.uid, "email": user.email, "name": user.display_name, "picture": user.photo_url}
        except Exception as e:
            logger.error(f"An unexpected error occurred during one-time token validation: {str(e)}")
            raise HTTPException(status_code=500, detail="Internal server error during token validation.")

    return await get_current_user_from_cookie(request)

# ... THE REST OF THE FILE REMAINS EXACTLY THE SAME ...
@router.post("/session-login", status_code=status.HTTP_200_OK)
async def session_login(request: SessionLoginRequest, response: Response):
    id_token = request.id_token
    expires_in = timedelta(days=14)
    try:
        decoded_token = firebase_auth.verify_id_token(id_token)
        uid = decoded_token['uid']
        one_time_token = secrets.token_hex(24)
        token_expires = datetime.now(timezone.utc) + timedelta(minutes=2)
        user_data_to_save = {
            'email': decoded_token.get('email'),
            'displayName': decoded_token.get('name'),
            'photoURL': decoded_token.get('picture'),
            'lastLogin': firestore.SERVER_TIMESTAMP,
            'oneTimeToken': {"token": one_time_token, "expires": token_expires}
        }
        user_ref = db.collection('users').document(uid)
        user_ref.set(user_data_to_save, merge=True)
        session_cookie = firebase_auth.create_session_cookie(id_token, expires_in=expires_in)
        is_secure = os.getenv('ENVIRONMENT') != 'development'
        response.set_cookie(
            key="session", value=session_cookie, httponly=True,
            secure=is_secure, samesite='lax', max_age=int(expires_in.total_seconds())
        )
        return {"status": "success", "one_time_token": one_time_token}
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Failed to process login: {str(e)}")
    
@router.post("/session-logout", status_code=status.HTTP_200_OK)
async def session_logout(response: Response, user: dict = Depends(get_current_user_from_cookie)):
    try:
        firebase_auth.revoke_refresh_tokens(user['uid'])
        response.delete_cookie(key="session")
        return {"status": "success"}
    except Exception as e:
        raise HTTPException(status_code=500, detail="Logout failed")