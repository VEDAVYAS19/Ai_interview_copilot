from datetime import datetime, timezone
from enum import Enum as PyEnum

from sqlalchemy import Column, DateTime, Enum as SAEnum, ForeignKey, Index, Integer
from sqlalchemy.orm import relationship

from app.db.database import Base


class SessionType(str, PyEnum):
    live = "live"
    mock = "mock"


class InterviewSession(Base):
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    resume_id = Column(Integer, ForeignKey("resumes.id", ondelete="CASCADE"), nullable=False, index=True)
    type = Column(
        SAEnum(
            SessionType,
            name="session_type",
            values_callable=lambda enum_cls: [e.value for e in enum_cls],
        ),
        nullable=False,
    )
    started_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)
    ended_at = Column(DateTime(timezone=True), nullable=True)

    user = relationship("User", backref="interview_sessions")
    resume = relationship("Resume", backref="interview_sessions")
    messages = relationship("Message", back_populates="session", cascade="all, delete-orphan")
    mock_interviews = relationship("MockInterview", back_populates="session", cascade="all, delete-orphan")

    __table_args__ = (
        Index("ix_sessions_user_type_ended_at", "user_id", "type", "ended_at"),
    )