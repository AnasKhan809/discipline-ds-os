"""
Progress router — /api/progress
"""
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select, func

from core.database import get_db
from core.deps import get_current_user
from models.user import User
from models.progress import Progress
from models.lesson import Lesson

router = APIRouter()


@router.get("/")
async def get_progress(
    user: User = Depends(get_current_user),
    db:   AsyncSession = Depends(get_db),
):
    prog_result = await db.execute(
        select(Progress).where(Progress.user_id == user.id)
    )
    progs = prog_result.scalars().all()

    total_lessons = await db.execute(select(func.count(Lesson.id)))
    total = total_lessons.scalar() or 1

    completed   = [p for p in progs if p.completed]
    avg_attempts = sum(p.attempts for p in progs) / len(progs) if progs else 0
    avg_thinking = sum(p.thinking_score or 0 for p in progs) / len(progs) if progs else 0

    return {
        "completed_count":    len(completed),
        "total_lessons":      total,
        "completion_pct":     round(len(completed) / total * 100),
        "avg_attempts":       round(avg_attempts, 1),
        "avg_thinking_score": round(avg_thinking, 1),
        "weak_topics":        user.weak_topics or [],
        "lessons": [
            {
                "lesson_id":      p.lesson_id,
                "completed":      p.completed,
                "attempts":       p.attempts,
                "thinking_score": p.thinking_score,
                "time_taken_sec": p.time_taken_sec,
                "completed_at":   p.completed_at.isoformat() if p.completed_at else None,
            }
            for p in progs
        ]
    }
