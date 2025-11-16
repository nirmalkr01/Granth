from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import chat, auth, history, code_router, user_profile, project_router
from groq import Groq
import os
import asyncio

app = FastAPI(title="Granth Backend")

# --- CORS Setup ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["Authorization", "Content-Type", "X-User-ID"],
)

# --- Routers ---
app.include_router(auth.router, prefix="/api")
app.include_router(chat.router, prefix="/api")
app.include_router(history.router, prefix="/api")
app.include_router(code_router.router, prefix="/api")
app.include_router(user_profile.router, prefix="/api")
app.include_router(project_router.router, prefix="/api")


# --- NEW SECTION: Groq Warm-Up on Startup ---
@app.on_event("startup")
async def warmup_groq():
    """
    This runs once when the FastAPI server starts.
    It pre-initializes the Groq model so the first user query is fast.
    """
    try:
        groq_client = Groq(api_key=os.getenv("GROQ_API_KEY"))
        # Do a small dummy request to load the model into memory
        groq_client.chat.completions.create(
            messages=[{"role": "system", "content": "Warm-up"}],
            model="openai/gpt-oss-120b"
        )
        print("✅ Groq model warm-up completed successfully.")
    except Exception as e:
        print(f"⚠️ Groq warm-up failed: {e}")


@app.get("/")
def read_root():
    return {"message": "Granth Backend is running"}
