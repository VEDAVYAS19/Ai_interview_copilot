from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.config import PINECONE_API_KEY, PINECONE_INDEX_NAME
from app.core.pinecone_store import query_pinecone
from app.core.search import score_chunks
from app.models.chunk import Chunk
from app.models.message import Message, MessageRole
from app.models.mock_interview import MockInterview
from app.models.resume import Resume
from app.models.session import InterviewSession, SessionType
from app.services.embeddings import get_embedding


def get_latest_resume_for_user(db: Session, user_id: int):
    return (
        db.query(Resume)
        .filter(Resume.user_id == user_id)
        .order_by(Resume.created_at.desc(), Resume.id.desc())
        .first()
    )


def is_latest_resume_for_user(db: Session, user_id: int, resume_id: int) -> bool:
    latest_resume = get_latest_resume_for_user(db, user_id)
    return bool(latest_resume and latest_resume.id == resume_id)


def get_active_session(db: Session, user_id: int, type: SessionType | str):
    session_type = SessionType(type) if not isinstance(type, SessionType) else type
    return (
        db.query(InterviewSession)
        .filter(
            InterviewSession.user_id == user_id,
            InterviewSession.type == session_type,
            InterviewSession.ended_at.is_(None),
        )
        .order_by(InterviewSession.started_at.desc(), InterviewSession.id.desc())
        .first()
    )


def create_session(db: Session, user_id: int, resume_id: int, type: SessionType | str):
    session_type = SessionType(type) if not isinstance(type, SessionType) else type

    active_session = get_active_session(db, user_id, session_type)
    if active_session and active_session.resume_id == resume_id:
        return active_session

    if active_session:
        end_session(db, active_session.id)

    session = InterviewSession(user_id=user_id, resume_id=resume_id, type=session_type)
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


def end_session(db: Session, session_id: int):
    session = db.query(InterviewSession).filter(InterviewSession.id == session_id).first()
    if not session:
        return None

    if session.ended_at is None:
        session.ended_at = datetime.now(timezone.utc)
        db.commit()
        db.refresh(session)

    return session


def save_message(db: Session, session_id: int, role: MessageRole | str, message: str):
    message_role = MessageRole(role) if not isinstance(role, MessageRole) else role
    row = Message(session_id=session_id, role=message_role, message=message)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def save_mock_interview(
    db: Session,
    session_id: int,
    question: str,
    user_answer: str | None = None,
    ai_feedback: str | None = None,
    score: float | None = None,
    entry_id: int | None = None,
):
    if entry_id is not None:
        row = (
            db.query(MockInterview)
            .filter(MockInterview.id == entry_id, MockInterview.session_id == session_id)
            .first()
        )
        if row is None:
            raise RuntimeError("Mock interview row not found for this session.")

        row.user_answer = user_answer
        row.ai_feedback = ai_feedback
        row.score = score
        db.commit()
        db.refresh(row)
        return row

    row = MockInterview(
        session_id=session_id,
        question=question,
        user_answer=user_answer,
        ai_feedback=ai_feedback,
        score=score,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def get_session_relevant_chunks(
    db: Session,
    user_id: int,
    session_resume_id: int,
    query_text: str,
    top_k: int = 3,
):
    query_embedding = get_embedding(query_text)
    pinecone_configured = bool((PINECONE_API_KEY or "").strip() and (PINECONE_INDEX_NAME or "").strip())
    use_pinecone = pinecone_configured and is_latest_resume_for_user(db, user_id, session_resume_id)

    top_matches = []
    if use_pinecone:
        try:
            top_matches = query_pinecone(user_id=user_id, query_embedding=query_embedding, top_k=top_k)
        except Exception:
            top_matches = []

    if not top_matches:
        db_chunks = db.query(Chunk).filter(Chunk.resume_id == session_resume_id).all()
        if not db_chunks:
            return []

        scored = score_chunks(query_text, query_embedding, db_chunks, top_k=top_k)
        top_matches = [{"content": s["content"], "score": s["score"]} for s in scored]

    relevant_chunks = [item["content"] for item in top_matches if item["score"] > 0.25]

    if not relevant_chunks and top_matches:
        relevant_chunks = [top_matches[0]["content"]]

    return relevant_chunks