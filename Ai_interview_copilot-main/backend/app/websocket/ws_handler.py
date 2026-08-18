import json

from fastapi import WebSocket, WebSocketDisconnect
from jose import JWTError, jwt
from sqlalchemy.orm import Session

from app.core.security import ALGORITHM, SECRET_KEY
from app.db.database import SessionLocal
from app.models.session import InterviewSession, SessionType
from app.services.llm import generate_answer, generate_followups
from app.services.session_service import (
    create_session,
    get_active_session,
    get_latest_resume_for_user,
    get_session_relevant_chunks,
    save_message,
)
from app.services.whisper_service import transcribe_audio


def get_user_from_token(token: str) -> int | None:
    try:
        payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
        user_id = payload.get("sub")
        if user_id is None:
            return None
        return int(user_id)
    except (JWTError, ValueError):
        return None


async def send_json(ws: WebSocket, data: dict):
    await ws.send_text(json.dumps(data))


def _resolve_session(raw):
    """
    Guard against get_active_session returning an unexecuted
    SQLAlchemy Query object instead of a model instance or None.
    If it's a Query, call .first() on it; otherwise return as-is.
    """
    if raw is None:
        return None
    # SQLAlchemy Query objects have a 'statement' attribute
    if hasattr(raw, "statement"):
        return raw.first()
    return raw


async def interview_ws_handler(
    websocket: WebSocket,
    token: str,
    session_id: int | None = None,
):
    user_id = get_user_from_token(token)
    if user_id is None:
        await websocket.close(code=4001)
        return

    await websocket.accept()
    print(f"[WS] User {user_id} connected")

    db: Session = SessionLocal()

    try:
        # ── Resolve session ────────────────────────────────────
        if session_id is not None:
            session = (
                db.query(InterviewSession)
                .filter(
                    InterviewSession.id == int(session_id),
                    InterviewSession.user_id == user_id,
                    InterviewSession.type == SessionType.live,
                )
                .first()
            )
            if session is None:
                await send_json(websocket, {
                    "type": "error",
                    "message": "Live session not found. Please start a new interview.",
                })
                await websocket.close(code=4002)
                return
        else:
            # Prefer an active live session that matches the user's latest resume
            latest_resume = get_latest_resume_for_user(db, user_id)
            latest_resume = _resolve_session(latest_resume)
            session = None
            if latest_resume:
                session = (
                    db.query(InterviewSession)
                    .filter(
                        InterviewSession.user_id == user_id,
                        InterviewSession.resume_id == latest_resume.id,
                        InterviewSession.type == SessionType.live,
                        InterviewSession.ended_at.is_(None),
                    )
                    .order_by(InterviewSession.started_at.desc(), InterviewSession.id.desc())
                    .first()
                )
            # Fallback to generic active session if none found for latest resume
            if session is None:
                raw = get_active_session(db, user_id, SessionType.live)
                session = _resolve_session(raw)

        # ── No existing session → create one ──────────────────
        if session is None:
            latest_resume = get_latest_resume_for_user(db, user_id)
            # Also guard this in case it returns a Query
            latest_resume = _resolve_session(latest_resume)

            if not latest_resume:
                await send_json(websocket, {
                    "type": "error",
                    "message": "No resume found. Please upload your resume first.",
                })
                await websocket.close(code=4002)
                return

            session = create_session(db, user_id, latest_resume.id, SessionType.live)
            # Guard create_session too
            session = _resolve_session(session)

        if session is None:
            await send_json(websocket, {
                "type": "error",
                "message": "Could not create interview session. Please try again.",
            })
            await websocket.close(code=4003)
            return

        await send_json(websocket, {
            "type": "connected",
            "message": "Interview session started. Start speaking!",
            "session_id": session.id,
            "resume_id":  session.resume_id,
        })

        # ── Helpers ────────────────────────────────────────────
        def build_answer_context(query_text: str):
            return get_session_relevant_chunks(
                db=db,
                user_id=user_id,
                session_resume_id=session.resume_id,
                query_text=query_text,
                top_k=3,
            )

        async def respond_to_prompt(prompt_text: str):
            if not prompt_text.strip():
                await send_json(websocket, {
                    "type": "error",
                    "message": "Please type a question or prompt before sending.",
                })
                return

            save_message(db, session.id, "user", prompt_text)
            await send_json(websocket, {"type": "transcript", "text": prompt_text})
            await send_json(websocket, {"type": "status", "message": "Finding relevant context..."})

            try:
                relevant_chunks = build_answer_context(prompt_text)
            except Exception as e:
                print(f"[WS] Context error: {e}")
                await send_json(websocket, {
                    "type": "error",
                    "message": "Vector search is temporarily unavailable. Please try again.",
                })
                return

            if not relevant_chunks:
                await send_json(websocket, {
                    "type": "error",
                    "message": "No relevant resume context found. Please upload your resume again.",
                })
                return

            await send_json(websocket, {"type": "status", "message": "Generating answer..."})

            answer = generate_answer(prompt_text, relevant_chunks)
            save_message(db, session.id, "ai", answer)

            await send_json(websocket, {"type": "answer", "text": answer})

            followups = generate_followups(prompt_text, answer, relevant_chunks)
            await send_json(websocket, {"type": "followups", "questions": followups})

        # ── Main receive loop ──────────────────────────────────
        while True:
            message = await websocket.receive()

            # Binary frame → audio bytes
            if message.get("bytes"):
                audio_bytes = message["bytes"]
                print(f"[WS] Received audio: {len(audio_bytes)} bytes")

                await send_json(websocket, {"type": "status", "message": "Transcribing..."})

                transcript = transcribe_audio(audio_bytes)
                if not transcript:
                    await send_json(websocket, {
                        "type": "error",
                        "message": "Could not transcribe audio. Please speak clearly and try again.",
                    })
                    continue

                save_message(db, session.id, "user", transcript)
                await send_json(websocket, {"type": "transcript", "text": transcript})
                await send_json(websocket, {"type": "status", "message": "Finding relevant context..."})

                try:
                    relevant_chunks = build_answer_context(transcript)
                except Exception as e:
                    print(f"[WS] Context error: {e}")
                    await send_json(websocket, {
                        "type": "error",
                        "message": "Vector search is temporarily unavailable. Please try again.",
                    })
                    continue

                if not relevant_chunks:
                    await send_json(websocket, {
                        "type": "error",
                        "message": "No relevant resume context found. Please upload your resume again.",
                    })
                    continue

                await send_json(websocket, {"type": "status", "message": "Generating answer..."})

                answer = generate_answer(transcript, relevant_chunks)
                save_message(db, session.id, "ai", answer)

                await send_json(websocket, {"type": "answer", "text": answer})

                followups = generate_followups(transcript, answer, relevant_chunks)
                await send_json(websocket, {"type": "followups", "questions": followups})

            # Text frame → JSON control messages
            elif message.get("text"):
                try:
                    data = json.loads(message["text"])
                    msg_type = data.get("type", "")

                    if msg_type == "ping":
                        await send_json(websocket, {"type": "pong"})

                    elif msg_type in {"prompt", "question"}:
                        # Support both "text" and "question" keys
                        text = data.get("text") or data.get("question") or ""
                        await respond_to_prompt(str(text))

                    elif isinstance(data.get("text"), str):
                        await respond_to_prompt(data["text"])

                except json.JSONDecodeError:
                    # Plain text fallback
                    await respond_to_prompt(message["text"])

    except WebSocketDisconnect:
        print(f"[WS] User {user_id} disconnected")

    except Exception as e:
        print(f"[WS ERROR] {e}")
        try:
            await send_json(websocket, {
                "type": "error",
                "message": "Something went wrong. Please reconnect.",
            })
        except Exception:
            pass

    finally:
        db.close()
        print(f"[WS] Session closed for user {user_id}")