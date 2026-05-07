"""Analytics router — behavior tracking and insights."""
from datetime import datetime, timezone, timedelta
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select

from core.database import get_db
from core.deps import get_current_user
from models.user import User
from models.progress import Progress, SessionLog
from pydantic import BaseModel

router = APIRouter()

class SessionStart(BaseModel):
    lessons_touched: list = []

class SessionEnd(BaseModel):
    session_id: int
    xp_earned:  int = 0
    lessons_touched: list = []


@router.get("/insights")
async def get_insights(
    user: User = Depends(get_current_user),
    db:   AsyncSession = Depends(get_db),
):
    prog_res = await db.execute(select(Progress).where(Progress.user_id == user.id))
    progs = prog_res.scalars().all()

    sess_res = await db.execute(select(SessionLog).where(SessionLog.user_id == user.id))
    sessions = sess_res.scalars().all()

    # Study time heatmap — last 28 days
    now = datetime.now(timezone.utc)
    heatmap = []
    for i in range(27, -1, -1):
        day = now - timedelta(days=i)
        day_sessions = [
            s for s in sessions
            if s.started_at and s.started_at.date() == day.date()
        ]
        total_sec = sum(s.duration_sec or 0 for s in day_sessions)
        intensity = 0
        if total_sec > 3600: intensity = 4
        elif total_sec > 1800: intensity = 3
        elif total_sec > 600: intensity = 2
        elif total_sec > 0: intensity = 1
        heatmap.append({"date": day.date().isoformat(), "intensity": intensity, "minutes": total_sec // 60})

    # Weak areas
    weak = user.weak_topics or []
    all_tags = ["variables","loops","functions","dicts","error handling","pandas","statistics","ml"]
    skill_map = []
    for tag in all_tags:
        tag_progs = [p for p in progs if True]  # simplified
        if tag in weak:
            score = 30
        elif any(p.completed for p in progs):
            score = 70
        else:
            score = 10
        skill_map.append({"topic": tag, "score": score, "is_weak": tag in weak})

    avg_thinking = sum(p.thinking_score or 0 for p in progs) / len(progs) if progs else 0
    avg_attempts  = sum(p.attempts for p in progs) / len(progs) if progs else 0
    total_study   = sum(s.duration_sec or 0 for s in sessions)

    discipline_index = "High 🔥" if user.streak >= 5 and avg_attempts < 3 else \
                       "Building 📈" if user.streak >= 2 else "Starting 🌱"

    return {
        "heatmap":          heatmap,
        "skill_map":        skill_map,
        "avg_thinking_pct": round(avg_thinking),
        "avg_attempts":     round(avg_attempts, 1),
        "total_study_min":  total_study // 60,
        "discipline_index": discipline_index,
        "streak":           user.streak,
        "xp":               user.xp,
        "weak_topics":      weak,
    }


@router.post("/session/start")
async def start_session(
    body: SessionStart,
    user: User = Depends(get_current_user),
    db:   AsyncSession = Depends(get_db),
):
    session = SessionLog(
        user_id=user.id,
        started_at=datetime.now(timezone.utc),
        lessons_touched=body.lessons_touched,
    )
    db.add(session)
    await db.flush()
    return {"session_id": session.id}


@router.post("/session/end")
async def end_session(
    body: SessionEnd,
    user: User = Depends(get_current_user),
    db:   AsyncSession = Depends(get_db),
):
    res = await db.execute(select(SessionLog).where(
        SessionLog.id == body.session_id, SessionLog.user_id == user.id
    ))
    session = res.scalar_one_or_none()
    if not session:
        return {"status": "not found"}
    session.ended_at = datetime.now(timezone.utc)
    if session.started_at:
        session.duration_sec = int((session.ended_at - session.started_at).total_seconds())
    session.xp_earned = body.xp_earned
    session.lessons_touched = body.lessons_touched
    return {"duration_sec": session.duration_sec, "xp_earned": body.xp_earned}
