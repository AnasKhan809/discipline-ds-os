"""
Lesson model — static curriculum data, seeded on startup.
"""
from sqlalchemy import String, Integer, Text, JSON, Enum
from sqlalchemy.orm import Mapped, mapped_column, relationship
from core.database import Base
import enum


class DifficultyEnum(str, enum.Enum):
    beginner     = "beginner"
    intermediate = "intermediate"
    advanced     = "advanced"


class Lesson(Base):
    __tablename__ = "lessons"

    id:         Mapped[int]    = mapped_column(Integer, primary_key=True)
    module:     Mapped[str]    = mapped_column(String(100), nullable=False)      # e.g. "python_basics"
    title:      Mapped[str]    = mapped_column(String(200), nullable=False)
    scenario:   Mapped[str]    = mapped_column(Text, nullable=False)
    question:   Mapped[str]    = mapped_column(Text, nullable=False)
    explanation:Mapped[str]    = mapped_column(Text, nullable=False)
    code_example:Mapped[str]   = mapped_column(Text, nullable=False)
    task:       Mapped[str]    = mapped_column(Text, nullable=False)
    hint:       Mapped[str]    = mapped_column(Text, nullable=False)
    solution_clue: Mapped[str] = mapped_column(Text, nullable=False)
    difficulty: Mapped[str]    = mapped_column(String(20), default="beginner")
    xp_reward:  Mapped[int]    = mapped_column(Integer, default=50)
    order_index:Mapped[int]    = mapped_column(Integer, default=0)
    tags:       Mapped[list]   = mapped_column(JSON, default=list)

    progress: Mapped[list] = relationship("Progress", back_populates="lesson", lazy="selectin")
