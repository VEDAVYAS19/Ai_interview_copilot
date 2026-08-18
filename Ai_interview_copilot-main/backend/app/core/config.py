import os
from pathlib import Path

from dotenv import load_dotenv


# Load backend/.env when the app starts so local dev picks up OAuth and API settings.
load_dotenv(dotenv_path=Path(__file__).resolve().parents[2] / ".env", override=False)


DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:1234@localhost:5432/ai_copilot_db")
PINECONE_API_KEY = os.getenv("PINECONE_API_KEY", "")
PINECONE_INDEX_NAME = os.getenv("PINECONE_INDEX_NAME", "")
GOOGLE_CLIENT_ID = os.getenv("GOOGLE_CLIENT_ID", "")
GOOGLE_CLIENT_SECRET = os.getenv("GOOGLE_CLIENT_SECRET", "")
# The redirect URI Google should call after auth (backend callback)
GOOGLE_REDIRECT_URI = os.getenv("GOOGLE_REDIRECT_URI", "http://localhost:8081/auth/google/callback")
# Frontend URL to redirect back to after successful OAuth
FRONTEND_URL = os.getenv("FRONTEND_URL", "http://localhost:8081")