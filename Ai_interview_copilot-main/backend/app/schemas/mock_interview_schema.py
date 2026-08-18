from typing import List, Optional

from pydantic import BaseModel, Field


class MockInterviewStartResponse(BaseModel):
    session_id: str
    question: str
    turns_completed: int = 0
    max_turns: int


class MockInterviewAnswerRequest(BaseModel):
    answer: str = Field(..., min_length=1, max_length=3000)


class MockInterviewAnswerResponse(BaseModel):
    session_id: str
    question: str
    answer: str
    score: int
    feedback: str
    strengths: List[str]
    improvements: List[str]
    ideal_answer: str
    next_question: Optional[str] = None
    turns_completed: int
    max_turns: int
    completed: bool
    history: Optional[List[dict]] = None


class MockInterviewSessionResponse(BaseModel):
    session_id: str
    question: Optional[str]
    turns_completed: int
    max_turns: int
    completed: bool
    history: list[dict]