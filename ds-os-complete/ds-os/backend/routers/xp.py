"""XP router — manual XP award (practice, projects)."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel
from core.database import get_db
from core.deps import get_current_user
from models.user import User

router = APIRouter()

class XPAward(BaseModel):
    amount: int
    reason: str

@router.post("/award")
async def award_xp(
    body: XPAward,
    user: User = Depends(get_current_user),
    db:   AsyncSession = Depends(get_db),
):
    if body.amount < 0 or body.amount > 500:
        raise HTTPException(400, "XP amount must be 0–500")
    prev_level = user.level
    user.xp += body.amount
    user.update_level()
    return {
        "xp_awarded": body.amount,
        "total_xp":   user.xp,
        "level_up":   user.level > prev_level,
        "new_level":  user.level,
        "reason":     body.reason,
    }
