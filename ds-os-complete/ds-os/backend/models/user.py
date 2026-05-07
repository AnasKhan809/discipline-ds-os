"""
User model — stores all profile, XP, streak, and weak topic data.
"""
from datetime import datetime, timezone
from typing import List, Optional
from sqlalchemy import String, Integer, Float, Boolean, DateTime, JSON
from sqlalchemy.orm import Mapped, mapped_column, relationship
from core.database import Base


class User(Base):
    __tablename__ = "users"

    id:           Mapped[int]           = mapped_column(Integer, primary_key=True, index=True)
    email:        Mapped[str]           = mapped_column(String(255), unique=True, index=True, nullable=False)
    name:         Mapped[str]           = mapped_column(String(100), nullable=False)
    hashed_pw:    Mapped[str]           = mapped_column(String(255), nullable=False)

    # Gamification
    xp:           Mapped[int]           = mapped_column(Integer, default=0)
    streak:       Mapped[int]           = mapped_column(Integer, default=0)
    level:        Mapped[int]           = mapped_column(Integer, default=1)
    last_active:  Mapped[Optional[datetime]] = mapped_column(DateTime(timezone=True), nullable=True)

    # Learning state
    weak_topics:  Mapped[Optional[List]] = mapped_column(JSON, default=list)
    penalty_mode: Mapped[bool]          = mapped_column(Boolean, default=False)

    # Timestamps
    created_at:   Mapped[datetime]      = mapped_column(
        DateTime(timezone=True), default=lambda: datetime.now(timezone.utc)
    )

    # Relationships
    progress:     Mapped[List["Progress"]] = relationship("Progress", back_populates="user", lazy="selectin")
    sessions:     Mapped[List["SessionLog"]] = relationship("SessionLog", back_populates="user", lazy="selectin")

    @property
    def level_name(self) -> str:
        names = ["Novice","Apprentice","Analyst","Practitioner","Expert","Master","Legend"]
        return names[min(self.level - 1, len(names) - 1)]

    @property
    def xp_to_next_level(self) -> int:
        return self.level * 300

    def update_level(self):
        new_level = max(1, self.xp // 300 + 1)
        if new_level > self.level:
            self.level = new_level
