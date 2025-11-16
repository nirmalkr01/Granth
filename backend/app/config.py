import os
import logging
from dotenv import load_dotenv
from firebase_admin import credentials, initialize_app, firestore
from google.oauth2 import service_account

# --- Logging Setup ---
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# --- Load .env file ---
load_dotenv()

# --- Firebase Setup ---
cred_path = os.getenv("FIREBASE_CREDENTIALS_PATH")
logger.info(f"Loading Firebase credentials from: {cred_path}")
if cred_path and os.path.exists(cred_path):
    cred = credentials.Certificate(cred_path)
    initialize_app(cred)
    db = firestore.client()
    logger.info("Firebase initialized successfully")
else:
    logger.error("Firebase credentials path not set or file not found")
    raise ValueError("Firebase credentials path not set or file not found in .env")

# --- Google Vision Service Account Setup ---
SERVICE_ACCOUNT_PATH = os.path.join(
    os.path.dirname(__file__), "../mimetic-gravity-475016-g3-b1d59eedc5f9.json"
)
if not os.path.exists(SERVICE_ACCOUNT_PATH):
    raise FileNotFoundError(
        f"Service account file not found at {SERVICE_ACCOUNT_PATH}. Please verify path."
    )

try:
    GOOGLE_CREDENTIALS = service_account.Credentials.from_service_account_file(
        SERVICE_ACCOUNT_PATH,
        scopes=["https://www.googleapis.com/auth/cloud-platform"]
    )
    logger.info("Google Vision Service Account loaded successfully.")
except Exception as e:
    logger.error(f"Failed to load Google service account: {e}")
    raise

# --- Serper API Key Setup ---
SERPER_API_KEY = os.getenv("SERPER_API_KEY")
if SERPER_API_KEY:
    logger.info("Serper API Key loaded successfully.")
else:
    logger.error("SERPER_API_KEY not found in .env file.")
    raise ValueError("SERPER_API_KEY not found in .env file.")
