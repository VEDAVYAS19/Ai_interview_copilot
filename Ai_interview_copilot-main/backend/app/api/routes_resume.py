from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from sqlalchemy.orm import Session
import fitz
import os
import json

from app.db.deps import get_db
from app.models.resume import Resume
from app.models.chunk import Chunk
from app.core.dependencies import get_current_user
from app.core.chunking import chunk_text
from app.core.embeddings import get_embedding
from app.core.pinecone_store import delete_user_vectors, store_chunks_in_pinecone
from app.core.config import PINECONE_API_KEY, PINECONE_INDEX_NAME
from app.models.session import SessionType
from app.services.session_service import create_session

router = APIRouter(prefix="/resume", tags=["Resume"])

UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)


@router.post("/upload")
async def upload_resume(
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user)
):
    user_id = int(user_id)
    pinecone_warning = None

    # keep Pinecone in sync with the latest resume per user (skip if not configured)
    pinecone_configured = bool((PINECONE_API_KEY or "").strip() and (PINECONE_INDEX_NAME or "").strip())

    if pinecone_configured:
        try:
            delete_user_vectors(user_id)
        except Exception as e:
            pinecone_warning = f"Could not clear existing vector data: {e}"

    # ==============================
    # ✅ STEP 2: VALIDATE FILE
    # ==============================

    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files allowed")

    file_path = os.path.join(UPLOAD_DIR, file.filename)

    # ==============================
    # ✅ STEP 3: SAVE FILE
    # ==============================

    with open(file_path, "wb") as f:
        content = await file.read()
        f.write(content)

    # ==============================
    # ✅ STEP 4: EXTRACT TEXT
    # ==============================

    try:
        doc = fitz.open(file_path)
        resume_text = ""

        for page in doc:
            resume_text += page.get_text()

        doc.close()

    except Exception:
        raise HTTPException(status_code=500, detail="Error reading PDF")

    if not resume_text.strip():
        raise HTTPException(status_code=400, detail="Empty or unreadable PDF")

    # ==============================
    # ✅ STEP 5: SAVE RESUME
    # ==============================

    new_resume = Resume(
        user_id=user_id,
        content=resume_text
    )

    db.add(new_resume)
    db.flush()  # get ID before commit

    # ==============================
    # ✅ STEP 6: CHUNK + EMBEDDING
    # ==============================

    chunks = chunk_text(resume_text)

    chunk_embeddings = []

    for chunk_content in chunks:
        embedding = get_embedding(chunk_content)
        chunk_embeddings.append(embedding)

        new_chunk = Chunk(
            resume_id=new_resume.id,
            content=chunk_content,
            embedding=json.dumps(embedding)
        )

        db.add(new_chunk)

    if pinecone_configured:
        try:
            store_chunks_in_pinecone(
                user_id=user_id,
                resume_id=new_resume.id,
                chunks=chunks,
                embeddings=chunk_embeddings,
            )
        except Exception as e:
            pinecone_warning = pinecone_warning or f"Could not store embeddings in Pinecone: {e}"
    else:
        # Pinecone not configured — proceed with DB-only storage
        pass

    db.commit()

    live_session = create_session(db, user_id, new_resume.id, SessionType.live)

    # ==============================
    # ✅ RESPONSE
    # ==============================

    return {
        "message": "Resume uploaded, replaced old data, chunked, and embedded successfully",
        "resume_id": new_resume.id,
        "live_session_id": live_session.id,
        "chunks_created": len(chunks),
        "preview": resume_text[:300],
        "pinecone_configured": pinecone_configured,
        "pinecone_warning": pinecone_warning,
    }