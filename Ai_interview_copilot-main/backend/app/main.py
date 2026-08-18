from fastapi import FastAPI, WebSocket, Query
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv
import os

# ==============================
# 🔐 LOAD ENV VARIABLES
# ==============================
load_dotenv()

# Optional debug (remove later)
print("HF KEY LOADED:", os.getenv("HF_API_KEY") is not None)

# ==============================
# 🚀 IMPORT ROUTERS
# ==============================
from app.api.routes_auth import router as auth_router
from app.api.routes_resume import router as resume_router
from app.api.routes_search import router as search_router
from app.api.routes_mock_interview import router as mock_interview_router
from app.api.routes_sessions import router as sessions_router
from app.websocket.ws_handler import interview_ws_handler
import app.models  # noqa: F401
from app.db.database import Base, engine

# ==============================
# 🚀 INIT FASTAPI APP
# ==============================
app = FastAPI(
    title="AI Interview Copilot",
    version="1.0"
)

frontend_origins = [
    origin.strip()
    for origin in os.getenv("FRONTEND_ORIGIN", "http://localhost:8080,http://localhost:8081").split(",")
    if origin.strip()
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=frontend_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ==============================
# 🔗 INCLUDE ROUTES
# ==============================
app.include_router(auth_router)
app.include_router(resume_router)
app.include_router(search_router)
app.include_router(mock_interview_router)
app.include_router(sessions_router)

Base.metadata.create_all(bind=engine)


# ==============================
# Health check
# ==============================
@app.get("/health")
def health_check():
    """Basic health check. Verifies Pinecone configuration when available."""
    from app.core import pinecone_store

    info = {"status": "ok"}

    # Check Pinecone config/index availability
    try:
        try:
            # call internal getter which raises descriptive errors
            pinecone_store._get_index()
            info["pinecone"] = "ok"
        except Exception as e:
            info["pinecone"] = f"error: {str(e)}"
    except Exception as e:
        info["pinecone"] = f"error: {str(e)}"

    return info

# ==============================
# 🔌 WEBSOCKET ROUTE
# ==============================
@app.websocket("/ws/interview")
async def websocket_interview(
    websocket: WebSocket,
    token: str = Query(...),
    session_id: int | None = Query(None),
):
    """
    WebSocket endpoint for live interview mode.
    Connect with: ws://localhost:8000/ws/interview?token=<jwt>

    Flow:
      1. Client sends binary audio frames (WebM/Opus from MediaRecorder)
      2. Server transcribes via Whisper
      3. Server runs RAG pipeline
      4. Server generates answer + follow-up questions
      5. All responses pushed back as JSON text frames
    """
    await interview_ws_handler(websocket, token, session_id)


# ==============================
# 🏠 ROOT ENDPOINT
# ==============================
@app.get("/")
def root():
    return {
        "message": "AI Interview Copilot API is running 🚀"
    }