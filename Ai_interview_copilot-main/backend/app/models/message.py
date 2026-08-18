from datetime import datetime, timezone
from enum import Enum as PyEnum

from sqlalchemy import Column, DateTime, Enum as SAEnum, ForeignKey, Index, Integer, Text
from sqlalchemy.orm import relationship

from app.db.database import Base


class MessageRole(str, PyEnum):
    user = "user"
    ai = "ai"


class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, index=True)
    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False, index=True)
    role = Column(
        SAEnum(
            MessageRole,
            name="message_role",
            values_callable=lambda enum_cls: [e.value for e in enum_cls],
        ),
        nullable=False,
    )
    message = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), default=lambda: datetime.now(timezone.utc), nullable=False)

    session = relationship("InterviewSession", back_populates="messages")

    __table_args__ = (
        Index("ix_messages_session_created_at", "session_id", "created_at"),
    )