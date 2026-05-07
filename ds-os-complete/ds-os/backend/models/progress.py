"""
Progress — tracks per-user per-lesson completion state.
SessionLog — tracks study sessions for behavior analytics.
"""
from datetime import datetime, timezone
from typing import Optional
from sqlalchemy import Integer, Boolean, Float, String, Text, DateTime, ForeignKey, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from core.database import Base


class Progress(Base):
    __tablename__ = "progress"

    id:             Mapped[int]   = mapped_column(Integer, primary_key=True)
    user_id:        Mapped[int]   = mapped_column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    lesson_id:      Mapped[int]   = mapped_column(Integer, ForeignKey("lessons.id"), nullable=False)

    completed:      Mapped[bool]  = mapped_column(Boolean, default=False)
    attempts:       Mapped[int]   = mapped_column(Integer, default=0)
    time_taken_sec: Mapped[Optional[int]]   = mapped_column(Integer, nullable=True)
    thinking_score: Mapped[Optional[float]] = mapped_column(Float, nullable=True)   # 0–100
    thinking_text:  Mapped[Optional[str]]   = mapped_column(Text, nullable=True)
    code_submitted: Mapped[Optional[str]]   = mapped_column(Text, nullable=True)

    completed_at: Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    started_at:   Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    user:   Mapped["User"]   = relationship("User",   back_populates="progress")
    lesson: Mapped["Lesson"] = relationship("Lesson", back_populates="progress")


class SessionLog(Base):
    __tablename__ = "session_logs"

    id:          Mapped[int]  = mapped_column(Integer, primary_key=True)
    user_id:     Mapped[int]  = mapped_column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    started_at:  Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    ended_at:    Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_sec:Mapped[Optional[int]]      = mapped_column(Integer, nullable=True)
    lessons_touched: Mapped[list]           = mapped_column(JSON, default=list)
    xp_earned:   Mapped[int]  = mapped_column(Integer, default=0)

    user: Mapped["User"] = relationship("User", back_populates="sessions")
