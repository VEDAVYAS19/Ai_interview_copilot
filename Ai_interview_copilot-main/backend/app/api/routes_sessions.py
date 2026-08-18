from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.db.deps import get_db
from app.models.message import Message
from app.models.mock_interview import MockInterview
from app.models.resume import Resume
from app.models.session import InterviewSession, SessionType

router = APIRouter(prefix="/sessions", tags=["Sessions"])


@router.get("/")
def list_sessions(db: Session = Depends(get_db), user_id: str = Depends(get_current_user)):
    user_id_int = int(user_id)

    sessions = (
        db.query(InterviewSession, Resume)
        .join(Resume, Resume.id == InterviewSession.resume_id)
        .filter(InterviewSession.user_id == user_id_int)
        .order_by(Resume.created_at.desc(), InterviewSession.started_at.desc(), InterviewSession.id.desc())
        .all()
    )

    message_counts = dict(
        db.query(Message.session_id, func.count(Message.id))
        .join(InterviewSession, InterviewSession.id == Message.session_id)
        .filter(InterviewSession.user_id == user_id_int)
        .group_by(Message.session_id)
        .all()
    )

    mock_counts = dict(
        db.query(MockInterview.session_id, func.count(MockInterview.id))
        .join(InterviewSession, InterviewSession.id == MockInterview.session_id)
        .filter(InterviewSession.user_id == user_id_int)
        .group_by(MockInterview.session_id)
        .all()
    )

    grouped: dict[int, dict] = {}

    for session, resume in sessions:
        resume_key = resume.id
        if resume_key not in grouped:
            grouped[resume_key] = {
                "resume_id": resume.id,
                "resume_label": f"Resume #{resume.id}",
                "resume_created_at": resume.created_at.isoformat() if resume.created_at else None,
                "sessions": [],
            }

        grouped[resume_key]["sessions"].append(
            {
                "id": session.id,
                "type": session.type.value if isinstance(session.type, SessionType) else str(session.type),
                "started_at": session.started_at.isoformat() if session.started_at else None,
                "ended_at": session.ended_at.isoformat() if session.ended_at else None,
                "message_count": int(message_counts.get(session.id, 0)),
                "mock_turn_count": int(mock_counts.get(session.id, 0)),
            }
        )

    return {"resumes": list(grouped.values())}


@router.get("/{session_id}")
def get_session(session_id: int, db: Session = Depends(get_db), user_id: str = Depends(get_current_user)):
    user_id_int = int(user_id)

    session = (
        db.query(InterviewSession)
        .join(Resume, Resume.id == InterviewSession.resume_id)
        .filter(InterviewSession.id == session_id, InterviewSession.user_id == user_id_int)
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    resume = db.query(Resume).filter(Resume.id == session.resume_id).first()
    if not resume:
        raise HTTPException(status_code=404, detail="Resume not found for session")

    base = {
        "session_id": session.id,
        # sequence number for this user's sessions for the same resume (1-based)
        "session_number": None,
        "resume_id": resume.id,
        "resume_label": f"Resume #{resume.id}",
        "resume_created_at": resume.created_at.isoformat() if resume.created_at else None,
        "type": session.type.value if isinstance(session.type, SessionType) else str(session.type),
        "started_at": session.started_at.isoformat() if session.started_at else None,
        "ended_at": session.ended_at.isoformat() if session.ended_at else None,
    }

    if session.type == SessionType.live:
        messages = (
            db.query(Message)
            .filter(Message.session_id == session.id)
            .order_by(Message.created_at.asc(), Message.id.asc())
            .all()
        )
        base["messages"] = [
            {
                "id": message.id,
                "role": message.role.value if hasattr(message.role, "value") else str(message.role),
                "message": message.message,
                "created_at": message.created_at.isoformat() if message.created_at else None,
            }
            for message in messages
        ]
        base["mock_interviews"] = []
    else:
        turns = (
            db.query(MockInterview)
            .filter(MockInterview.session_id == session.id)
            .order_by(MockInterview.created_at.asc(), MockInterview.id.asc())
            .all()
        )
        base["messages"] = []
        base["mock_interviews"] = [
            {
                "id": turn.id,
                "question": turn.question,
                "user_answer": turn.user_answer,
                "ai_feedback": turn.ai_feedback,
                "score": turn.score,
                "created_at": turn.created_at.isoformat() if turn.created_at else None,
            }
            for turn in turns
        ]

    # Compute 1-based sequence number for this user's sessions for the same resume
    try:
        seq_count = (
            db.query(func.count(InterviewSession.id))
            .filter(
                InterviewSession.user_id == user_id_int,
                InterviewSession.resume_id == session.resume_id,
                InterviewSession.started_at <= session.started_at,
            )
            .scalar()
        )
        base["session_number"] = int(seq_count) if seq_count is not None else None
    except Exception:
        base["session_number"] = None

    return base
