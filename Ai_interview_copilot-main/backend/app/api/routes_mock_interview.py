from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.db.deps import get_db
from app.models.chunk import Chunk
from app.models.resume import Resume
from app.models.mock_interview import MockInterview
from app.models.session import InterviewSession, SessionType
from app.schemas.mock_interview_schema import (
    MockInterviewAnswerRequest,
    MockInterviewAnswerResponse,
    MockInterviewSessionResponse,
    MockInterviewStartResponse,
)
from app.services.llm import evaluate_mock_answer, generate_mock_question
from app.services.session_service import (
    create_session,
    end_session,
    get_latest_resume_for_user,
    save_mock_interview,
)


router = APIRouter(prefix="/mock-interview", tags=["Mock Interview"])

MAX_TURNS = 5


def _generate_unique_question(resume_chunks: list[str], asked_questions: list[str]) -> str:
    last_question = ""

    for _ in range(3):
        question = generate_mock_question(resume_chunks, asked_questions)
        last_question = question
        if question not in asked_questions:
            return question

    return last_question


def _load_resume_chunks(db: Session, session: InterviewSession) -> list[str]:
    chunks = db.query(Chunk).filter(Chunk.resume_id == session.resume_id).all()
    if not chunks:
        raise HTTPException(status_code=404, detail="No resume data found. Please upload your resume first.")
    return [chunk.content for chunk in chunks]


def _get_session(db: Session, session_id: str, user_id: int) -> InterviewSession:
    try:
        session_id_int = int(session_id)
    except ValueError:
        raise HTTPException(status_code=404, detail="Mock interview session not found")

    session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.id == session_id_int,
            InterviewSession.user_id == user_id,
            InterviewSession.type == SessionType.mock,
        )
        .first()
    )
    if not session:
        raise HTTPException(status_code=404, detail="Mock interview session not found")
    return session


def _serialize_history(session_id: int, db: Session) -> list[dict]:
    rows = (
        db.query(MockInterview)
        .filter(MockInterview.session_id == session_id)
        .order_by(MockInterview.created_at.asc(), MockInterview.id.asc())
        .all()
    )

    return [
        {
            "question": row.question,
            "answer": row.user_answer,
            "score": row.score,
            "feedback": row.ai_feedback,
            "created_at": row.created_at.isoformat() if row.created_at else None,
        }
        for row in rows
    ]


@router.post("/start", response_model=MockInterviewStartResponse)
def start_mock_interview(
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user),
):
    user_id_int = int(user_id)
    latest_resume = get_latest_resume_for_user(db, user_id_int)
    if not latest_resume:
        raise HTTPException(status_code=404, detail="No resume data found. Please upload your resume first.")
    # Reuse a single mock session per resume. If one exists (even if ended), reopen it.
    session = (
        db.query(InterviewSession)
        .filter(
            InterviewSession.user_id == user_id_int,
            InterviewSession.resume_id == latest_resume.id,
            InterviewSession.type == SessionType.mock,
        )
        .order_by(InterviewSession.started_at.desc(), InterviewSession.id.desc())
        .first()
    )
    if session is None:
        session = create_session(db, user_id_int, latest_resume.id, SessionType.mock)
    else:
        # If the session was ended, reopen it so new mock turns can be appended to the same session
        if session.ended_at is not None:
            session.ended_at = None
            db.commit()
            db.refresh(session)

    resume_chunks = _load_resume_chunks(db, session)
    pending_row = (
        db.query(MockInterview)
        .filter(MockInterview.session_id == session.id, MockInterview.user_answer.is_(None))
        .order_by(MockInterview.created_at.asc(), MockInterview.id.asc())
        .first()
    )

    if pending_row is None:
        first_question = _generate_unique_question(resume_chunks, [])
        save_mock_interview(db, session.id, first_question)
        current_question = first_question
    else:
        current_question = pending_row.question

    turns_completed = len(
        [row for row in _serialize_history(session.id, db) if row["answer"] is not None]
    )

    return MockInterviewStartResponse(
        session_id=str(session.id),
        question=current_question,
        turns_completed=turns_completed,
        max_turns=MAX_TURNS,
    )


@router.get("/{session_id}", response_model=MockInterviewSessionResponse)
def get_mock_interview_session(
    session_id: str,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user),
):
    session = _get_session(db, session_id, int(user_id))
    history = _serialize_history(session.id, db)
    current_question = None
    pending_row = (
        db.query(MockInterview)
        .filter(MockInterview.session_id == session.id, MockInterview.user_answer.is_(None))
        .order_by(MockInterview.created_at.asc(), MockInterview.id.asc())
        .first()
    )
    if pending_row:
        current_question = pending_row.question
    elif history:
        current_question = history[-1]["question"]

    return MockInterviewSessionResponse(
        session_id=session_id,
        question=current_question,
        turns_completed=len([row for row in history if row["answer"] is not None]),
        max_turns=MAX_TURNS,
        completed=session.ended_at is not None,
        history=history,
    )


@router.post("/{session_id}/answer", response_model=MockInterviewAnswerResponse)
def submit_mock_answer(
    session_id: str,
    payload: MockInterviewAnswerRequest,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user),
):
    session = _get_session(db, session_id, int(user_id))

    if session.ended_at is not None:
        raise HTTPException(status_code=400, detail="This mock interview session is already completed")

    pending_row = (
        db.query(MockInterview)
        .filter(MockInterview.session_id == session.id, MockInterview.user_answer.is_(None))
        .order_by(MockInterview.created_at.asc(), MockInterview.id.asc())
        .first()
    )
    if not pending_row:
        raise HTTPException(status_code=400, detail="No active question available for this session")

    resume_chunks = _load_resume_chunks(db, session)
    evaluation = evaluate_mock_answer(pending_row.question, payload.answer, resume_chunks)
    save_mock_interview(
        db,
        session.id,
        pending_row.question,
        user_answer=payload.answer,
        ai_feedback=evaluation["feedback"],
        score=float(evaluation["score"]),
        entry_id=pending_row.id,
    )

    turns_completed = len(
        [
            row for row in _serialize_history(session.id, db)
            if row["answer"] is not None
        ]
    )

    next_question = None
    completed = turns_completed >= MAX_TURNS

    if not completed:
        asked_questions = [row["question"] for row in _serialize_history(session.id, db)]
        next_question = _generate_unique_question(resume_chunks, asked_questions)
        save_mock_interview(db, session.id, next_question)
    else:
        # Do not end the session on completion; keep a single session per resume and preserve history.
        next_question = None
    history = _serialize_history(session.id, db)

    return MockInterviewAnswerResponse(
        session_id=session_id,
        question=pending_row.question,
        answer=payload.answer,
        score=evaluation["score"],
        feedback=evaluation["feedback"],
        strengths=evaluation["strengths"],
        improvements=evaluation["improvements"],
        ideal_answer=evaluation["ideal_answer"],
        next_question=next_question,
        turns_completed=turns_completed,
        max_turns=MAX_TURNS,
        completed=completed,
        history=history,
    )


@router.delete("/{session_id}")
def reset_mock_interview_session(
    session_id: str,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user),
):
    session = _get_session(db, session_id, int(user_id))
    history = _serialize_history(session.id, db)
    end_session(db, session.id)
    return {"message": "Mock interview session reset", "session_id": session_id, "turns_completed": len([row for row in history if row["answer"] is not None])}