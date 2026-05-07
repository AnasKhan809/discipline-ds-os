"""
Test suite for Discipline DS OS API.
Run: pytest tests/ -v
"""
import pytest
import pytest_asyncio
from httpx import AsyncClient, ASGITransport
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession

import sys, os
sys.path.insert(0, os.path.dirname(os.path.dirname(__file__)))

# Use in-memory SQLite for tests
os.environ["DATABASE_URL"] = "sqlite+aiosqlite:///./test_discipline.db"
os.environ["SECRET_KEY"] = "test-secret-key-for-tests-only-32chars+"

from main import app
from core.database import get_db, Base, create_tables

TEST_USER = {"name": "Test User", "email": "test@example.com", "password": "testpass123"}


@pytest_asyncio.fixture(scope="session")
async def setup_db():
    await create_tables()
    yield
    # cleanup
    import os as _os
    if _os.path.exists("test_discipline.db"):
        _os.remove("test_discipline.db")


@pytest_asyncio.fixture
async def client(setup_db):
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as c:
        yield c


@pytest_asyncio.fixture
async def auth_client(client):
    """Client with a registered + logged-in user."""
    await client.post("/api/auth/register", json=TEST_USER)
    resp = await client.post("/api/auth/login", data={"username": TEST_USER["email"], "password": TEST_USER["password"]})
    token = resp.json()["access_token"]
    client.headers["Authorization"] = f"Bearer {token}"
    return client


# ── Auth tests ───────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_register(client):
    resp = await client.post("/api/auth/register", json={
        "name": "Alice", "email": "alice@test.com", "password": "secret123"
    })
    assert resp.status_code == 201
    data = resp.json()
    assert "access_token" in data
    assert data["user"]["email"] == "alice@test.com"
    assert data["user"]["xp"] == 0


@pytest.mark.asyncio
async def test_register_duplicate(client):
    await client.post("/api/auth/register", json={"name":"Bob","email":"bob@test.com","password":"pass"})
    resp = await client.post("/api/auth/register", json={"name":"Bob2","email":"bob@test.com","password":"pass"})
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_login(client):
    await client.post("/api/auth/register", json={"name":"Carol","email":"carol@test.com","password":"pass123"})
    resp = await client.post("/api/auth/login", data={"username":"carol@test.com","password":"pass123"})
    assert resp.status_code == 200
    assert "access_token" in resp.json()


@pytest.mark.asyncio
async def test_login_wrong_password(client):
    resp = await client.post("/api/auth/login", data={"username":"nobody@test.com","password":"wrong"})
    assert resp.status_code == 401


@pytest.mark.asyncio
async def test_me(auth_client):
    resp = await auth_client.get("/api/auth/me")
    assert resp.status_code == 200
    assert resp.json()["email"] == TEST_USER["email"]


# ── Lesson tests ─────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_list_lessons(auth_client):
    resp = await auth_client.get("/api/lessons/")
    assert resp.status_code == 200
    lessons = resp.json()
    assert len(lessons) == 6
    assert lessons[0]["title"] == "Why Python for Data Science?"


@pytest.mark.asyncio
async def test_get_lesson(auth_client):
    resp = await auth_client.get("/api/lessons/1")
    assert resp.status_code == 200
    lesson = resp.json()
    assert lesson["id"] == 1
    assert "explanation" in lesson
    assert "code_example" in lesson


@pytest.mark.asyncio
async def test_get_nonexistent_lesson(auth_client):
    resp = await auth_client.get("/api/lessons/999")
    assert resp.status_code == 404


@pytest.mark.asyncio
async def test_submit_thinking_too_short(auth_client):
    resp = await auth_client.post("/api/lessons/1/think", json={"thinking_text": "short"})
    assert resp.status_code == 400


@pytest.mark.asyncio
async def test_submit_thinking_ok(auth_client):
    resp = await auth_client.post("/api/lessons/1/think", json={
        "thinking_text": "Python has much better scalability because it can handle millions of rows with pandas and numpy without crashing like Excel does."
    })
    assert resp.status_code == 200
    data = resp.json()
    assert data["unlocked"] is True
    assert data["thinking_score"] > 0


@pytest.mark.asyncio
async def test_submit_task_passed(auth_client):
    # Submit thinking first
    await auth_client.post("/api/lessons/1/think", json={
        "thinking_text": "Python handles millions of rows automatically via pandas. Excel breaks at large scale."
    })
    resp = await auth_client.post("/api/lessons/1/submit", json={
        "code": "name = 'Alice'\nyear = 2026\nprint(f'My name is {name} and it is {year}')",
        "passed": True,
        "time_taken_sec": 120
    })
    assert resp.status_code == 200
    data = resp.json()
    assert data["completed"] is True
    assert data["xp_awarded"] > 0


@pytest.mark.asyncio
async def test_submit_task_failed(auth_client):
    resp = await auth_client.post("/api/lessons/1/submit", json={
        "code": "# nothing useful",
        "passed": False
    })
    assert resp.status_code == 200
    data = resp.json()
    assert data["xp_awarded"] == 0


# ── Progress tests ───────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_get_progress(auth_client):
    resp = await auth_client.get("/api/progress/")
    assert resp.status_code == 200
    data = resp.json()
    assert "completed_count" in data
    assert "total_lessons" in data


# ── XP tests ─────────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_award_xp(auth_client):
    resp = await auth_client.post("/api/xp/award", json={"amount": 25, "reason": "practice"})
    assert resp.status_code == 200
    data = resp.json()
    assert data["xp_awarded"] == 25


@pytest.mark.asyncio
async def test_award_xp_too_large(auth_client):
    resp = await auth_client.post("/api/xp/award", json={"amount": 9999, "reason": "cheat"})
    assert resp.status_code == 400


# ── Health check ─────────────────────────────────────────────────────
@pytest.mark.asyncio
async def test_health(client):
    resp = await client.get("/health")
    assert resp.status_code == 200
    assert resp.json()["status"] == "healthy"
