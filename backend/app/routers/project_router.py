from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from app.config import db
from app.routers.auth import get_user_from_token_or_cookie
from firebase_admin import firestore
import logging
import re

router = APIRouter()
logger = logging.getLogger(__name__)

# --- MODIFIED: Model for creating a project from a prompt ---
class ProjectCreate(BaseModel):
    prompt: str

# Model for project data (used for GET and response of POST)
class Project(BaseModel):
    id: str | None = None
    name: str
    tech_stack: str
    createdAt: str | None = None

# --- NEW: Helper function to parse name and tech from a prompt ---
def parse_project_prompt(prompt: str) -> tuple[str, str]:
    """
    Parses a prompt to extract a project name and technology stack.
    """
    name = "Untitled Project"
    tech_stack = "Unknown"

    # Regex to find name in quotes or after keywords like 'called' or 'named'
    name_match = re.search(r"(?:called|named)\s+['\"]([^'\"]+)['\"]", prompt, re.IGNORECASE)
    if not name_match:
        # Fallback to finding any quoted string as the name
        name_match = re.search(r"['\"]([^'\"]+)['\"]", prompt)
    
    if name_match:
        name = name_match.group(1).strip()
    else:
        # As a last resort, use the first part of the prompt
        name = prompt.split("using")[0].strip()
        if len(name) > 50:
            name = "Untitled Project"

    # Simple keyword search for technology stack
    prompt_lower = prompt.lower()
    if "react" in prompt_lower:
        tech_stack = "React"
    elif "python" in prompt_lower:
        tech_stack = "Python"
    elif "next.js" in prompt_lower or "nextjs" in prompt_lower:
        tech_stack = "Next.js"
    elif "html" in prompt_lower or "css" in prompt_lower or "javascript" in prompt_lower:
        tech_stack = "HTML/CSS/JS"
        
    return name, tech_stack

@router.get("/projects", response_model=list[Project])
async def get_projects(user: dict = Depends(get_user_from_token_or_cookie)):
    user_id = user['uid']
    try:
        projects_ref = db.collection('users').document(user_id).collection('projects').order_by("createdAt", direction=firestore.Query.DESCENDING)
        projects = []
        for doc in projects_ref.stream():
            project_data = doc.to_dict()
            project_data['id'] = doc.id
            # Convert timestamp to ISO 8601 string for frontend
            if 'createdAt' in project_data and hasattr(project_data['createdAt'], 'isoformat'):
                project_data['createdAt'] = project_data['createdAt'].isoformat()
            projects.append(project_data)
        return projects
    except Exception as e:
        logger.error(f"Error fetching projects for user {user_id}: {e}")
        raise HTTPException(status_code=500, detail="Could not fetch projects.")

# --- MODIFIED: The create_project endpoint now accepts a prompt ---
@router.post("/projects", response_model=Project)
async def create_project(creation_request: ProjectCreate, user: dict = Depends(get_user_from_token_or_cookie)):
    user_id = user['uid']
    try:
        # Parse the prompt to get project details
        name, tech_stack = parse_project_prompt(creation_request.prompt)
        
        project_data = {
            "name": name,
            "tech_stack": tech_stack,
            "createdAt": firestore.SERVER_TIMESTAMP
        }
        
        projects_ref = db.collection('users').document(user_id).collection('projects')
        _, new_doc_ref = projects_ref.add(project_data)
        
        # Create the response object
        response_project = Project(
            id=new_doc_ref.id,
            name=name,
            tech_stack=tech_stack,
        )
        logger.info(f"Initialized project '{response_project.name}' with ID {response_project.id} for user {user_id}.")
        
        return response_project
    except Exception as e:
        logger.error(f"Error creating project for user {user_id}: {e}")
        raise HTTPException(status_code=500, detail="Could not create project.")