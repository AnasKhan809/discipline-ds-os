"""
Auth router — /api/auth/register, /login, /me
"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordRequestForm
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel, EmailStr, field_validator

from core.database import get_db
from core.security import hash_password, verify_password, create_access_token
from core.deps import get_current_user
from models.user import User

router = APIRouter()


# ── Schemas ──────────────────────────────────────────────────────────
class RegisterRequest(BaseModel):
    name:     str
    email:    EmailStr
    password: str

    @field_validator("password")
    @classmethod
    def password_strength(cls, v):
        if len(v) < 6:
            raise ValueError("Password must be at least 6 characters")
        return v

class TokenResponse(BaseModel):
    access_token: str
    token_type:   str = "bearer"
    user:         dict

class UserOut(BaseModel):
    id:         int
    name:       str
    email:      str
    xp:         int
    streak:     int
    level:      int
    level_name: str
    xp_to_next: int
    weak_topics: list


# ── Helpers ──────────────────────────────────────────────────────────
def serialize_user(user: User) -> dict:
    return {
        "id":         user.id,
        "name":       user.name,
        "email":      user.email,
        "xp":         user.xp,
        "streak":     user.streak,
        "level":      user.level,
        "level_name": user.level_name,
        "xp_to_next": user.xp_to_next_level,
        "weak_topics":user.weak_topics or [],
        "penalty_mode": user.penalty_mode,
    }


# ── Endpoints ─────────────────────────────────────────────────────────
@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED)
async def register(body: RegisterRequest, db: AsyncSession = Depends(get_db)):
    existing = await db.execute(select(User).where(User.email == body.email))
    if existing.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Email already registered")

    user = User(
        name=body.name,
        email=body.email,
        hashed_pw=hash_password(body.password),
        last_active=datetime.now(timezone.utc),
    )
    db.add(user)
    await db.flush()   # get user.id before commit

    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.post("/login", response_model=TokenResponse)
async def login(form: OAuth2PasswordRequestForm = Depends(), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(User).where(User.email == form.username))
    user = result.scalar_one_or_none()

    if not user or not verify_password(form.password, user.hashed_pw):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # update streak
    now = datetime.now(timezone.utc)
    if user.last_active:
        delta = (now - user.last_active).days
        if delta == 1:
            user.streak += 1
        elif delta > 1:
            user.streak = 1   # reset streak
    else:
        user.streak = 1
    user.last_active = now

    token = create_access_token({"sub": str(user.id)})
    return {"access_token": token, "token_type": "bearer", "user": serialize_user(user)}


@router.get("/me")
async def me(current_user: User = Depends(get_current_user)):
    return serialize_user(current_user)


@router.patch("/settings")
async def update_settings(
    body: dict,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if "penalty_mode" in body:
        current_user.penalty_mode = bool(body["penalty_mode"])
    if "name" in body:
        current_user.name = str(body["name"])[:100]
    return serialize_user(current_user)
