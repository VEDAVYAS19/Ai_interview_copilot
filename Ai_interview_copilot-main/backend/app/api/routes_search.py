from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.deps import get_db
from app.core.dependencies import get_current_user
from app.services.llm import generate_answer, generate_followups
from app.models.session import InterviewSession, SessionType
from app.services.session_service import (
    create_session,
    get_active_session,
    get_latest_resume_for_user,
    get_session_relevant_chunks,
    save_message,
)


router = APIRouter(prefix="/search", tags=["Search"])


@router.post("/")
def semantic_search(
    query: str,
    session_id: int | None = None,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user)
):
    try:
        user_id = int(user_id)

        if session_id is not None:
            session = (
                db.query(InterviewSession)
                .filter(
                    InterviewSession.id == session_id,
                    InterviewSession.user_id == user_id,
                    InterviewSession.type == SessionType.live,
                )
                .first()
            )
            if not session:
                raise HTTPException(status_code=404, detail="Live session not found")
        else:
            session = get_active_session(db, user_id, SessionType.live)

        if not session:
            latest_resume = get_latest_resume_for_user(db, user_id)
            if not latest_resume:
                raise HTTPException(status_code=404, detail="No resume data found. Please upload your resume first.")
            session = create_session(db, user_id, latest_resume.id, SessionType.live)

        save_message(db, session.id, "user", query)

        relevant_chunks = get_session_relevant_chunks(
            db=db,
            user_id=user_id,
            session_resume_id=session.resume_id,
            query_text=query,
            top_k=3,
        )

        if not relevant_chunks:
            raise HTTPException(status_code=404, detail="No relevant resume chunks found for this session.")

        answer = generate_answer(query, relevant_chunks)
        save_message(db, session.id, "ai", answer)

        return {
            "query": query,
            "answer": answer,
            "session_id": session.id,
            "resume_id": session.resume_id,
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/followups")
def get_followup_questions(
    query: str,
    session_id: int | None = None,
    db: Session = Depends(get_db),
    user_id: str = Depends(get_current_user)
):
    """
    Given an interview question, runs the full RAG pipeline,
    generates an answer, then returns 3 follow-up questions
    an interviewer would realistically ask next.
    """
    try:
        user_id = int(user_id)

        if session_id is not None:
            session = (
                db.query(InterviewSession)
                .filter(
                    InterviewSession.id == session_id,
                    InterviewSession.user_id == user_id,
                    InterviewSession.type == SessionType.live,
                )
                .first()
            )
            if not session:
                raise HTTPException(status_code=404, detail="Live session not found")
        else:
            session = get_active_session(db, user_id, SessionType.live)

        if not session:
            latest_resume = get_latest_resume_for_user(db, user_id)
            if not latest_resume:
                raise HTTPException(status_code=404, detail="No resume data found. Please upload your resume first.")
            session = create_session(db, user_id, latest_resume.id, SessionType.live)

        save_message(db, session.id, "user", query)

        relevant_chunks = get_session_relevant_chunks(
            db=db,
            user_id=user_id,
            session_resume_id=session.resume_id,
            query_text=query,
            top_k=3,
        )

        if not relevant_chunks:
            raise HTTPException(status_code=404, detail="No relevant resume chunks found for this session.")

        answer = generate_answer(query, relevant_chunks)
        save_message(db, session.id, "ai", answer)

        followups = generate_followups(query, answer, relevant_chunks)

        return {
            "query": query,
            "answer": answer,
            "session_id": session.id,
            "resume_id": session.resume_id,
            "followup_questions": followups
        }

    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))