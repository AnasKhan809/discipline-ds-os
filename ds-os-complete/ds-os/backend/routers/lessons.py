"""
Lessons router — /api/lessons
GET  /            → all lessons (with user's completion status)
GET  /:id         → single lesson detail
POST /:id/think   → submit thinking answer (unlocks explanation)
POST /:id/submit  → submit code task (validates, awards XP)
"""
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import select
from pydantic import BaseModel
from typing import Optional

from core.database import get_db
from core.deps import get_current_user
from models.user import User
from models.lesson import Lesson
from models.progress import Progress

router = APIRouter()

LESSON_SEED = [
    {
        "id": 1, "module": "python_basics", "order_index": 1,
        "title": "Why Python for Data Science?",
        "difficulty": "beginner", "xp_reward": 50,
        "tags": ["python", "intro", "motivation"],
        "scenario": "A Mumbai hospital has 10,000 patient records in Excel. A doctor needs: which age group has the highest readmission rate? The analyst has 2 hours. Excel will crash. Python finishes in 3 minutes.",
        "question": "Before we explain: what is Python's biggest advantage over Excel for 10,000-row analysis? Be specific.",
        "explanation": "Python's power is automation + reproducibility + scale. Excel breaks above ~1M rows. Python lets you write logic once, run it on next month's data instantly. pandas gives SQL-like power on any dataset. numpy handles math at C speed. The real difference: code is version-controlled and auditable.",
        "code_example": "import pandas as pd\ndf = pd.read_csv('patients.csv')\nresult = df.groupby('age_group')['readmitted'].mean()\nprint(result.sort_values(ascending=False))",
        "task": "Write Python code that creates a variable with your name, a variable for the year 2026, and prints both in a formatted message.",
        "hint": "Use f-strings: name = 'YourName' then print(f'My name is {name}...')",
        "solution_clue": "Need: at least 1 variable, 1 print() call with a message.",
    },
    {
        "id": 2, "module": "python_basics", "order_index": 2,
        "title": "Variables & Data Types",
        "difficulty": "beginner", "xp_reward": 60,
        "tags": ["variables", "types", "str", "int", "float", "bool"],
        "scenario": "A fintech startup stores balance as a string. '99.99' + '50.00' = '99.9950.00'. The billing system silently charges ₹0 to 50,000 users. This is a real production bug caused by wrong types.",
        "question": "Why would storing a number as a string cause silent bugs? Think through what Python does when you add two strings.",
        "explanation": "Python's 4 core types: str (text), int (whole numbers), float (decimals), bool (True/False). Strings use + for concatenation. '99.99' + '50.00' = '99.9950.00'. Always store money as float. Check types with type(). Type errors are the #1 cause of silent bugs in data pipelines.",
        "code_example": "name = 'Priya Sharma'  # str\nage = 27               # int\nbalance = 15432.75     # float\nis_premium = True      # bool\nprint(type(balance))   # <class 'float'>",
        "task": "Create 4 variables: name (str), age (int), gpa (float), is_student (bool). Print each with type(). Call type() at least 3 times.",
        "hint": "print(type(age)) shows <class 'int'>. Do this for each variable.",
        "solution_clue": "4 variables + type() on each + 4 print statements.",
    },
    {
        "id": 3, "module": "python_basics", "order_index": 3,
        "title": "Lists & Loops",
        "difficulty": "beginner", "xp_reward": 70,
        "tags": ["lists", "loops", "for", "sum", "enumerate"],
        "scenario": "Monthly sales: [45000,52000,48000,61000,55000,49000,67000,71000,63000,58000,74000,82000]. Find total, average, best month, months above average. Without loops: 20 lines. With loops: 8.",
        "question": "Without Python — estimate the average of those 12 numbers. Which index (0–11) is the worst month?",
        "explanation": "for loops iterate over every element — this scales from 12 to 12 million without changing code. sum(), len(), max(), min() are built-ins. enumerate() gives index+value pairs. This is the foundation of all data processing.",
        "code_example": "sales = [45000, 52000, 48000, 61000]\navg = sum(sales) / len(sales)\nabove_avg = [s for s in sales if s > avg]\nfor i, month in enumerate(sales):\n    print(f'Month {i+1}: {month}')",
        "task": "Create a list of 5 numbers. Use a for loop to print each number and say even or odd. Also print the sum and average.",
        "hint": "if num % 2 == 0: print('even'). Sum = sum(lst), Avg = sum(lst)/len(lst).",
        "solution_clue": "Need: list, for loop, % 2 check, sum() call.",
    },
    {
        "id": 4, "module": "python_basics", "order_index": 4,
        "title": "Functions: Reusable Logic",
        "difficulty": "intermediate", "xp_reward": 80,
        "tags": ["functions", "def", "return", "DRY", "docstrings"],
        "scenario": "An analyst copies 30 lines of code every Friday. In 3 months, 12 slightly different versions exist. A bug in one: exists in 11 others. Nobody knows which is correct.",
        "question": "Name 3 specific problems that arise when you copy code instead of writing functions. Think about maintenance, testing, collaboration.",
        "explanation": "Functions are the atomic unit of reusable, testable logic. DRY: Don't Repeat Yourself. A good function has: clear name, typed parameters, single responsibility, return value. Functions make unit testing possible — you cannot test pasted code.",
        "code_example": "def analyze_region(sales: list, region: str) -> dict:\n    \"\"\"Analyze sales for a region.\"\"\"\n    return {'region': region, 'total': sum(sales),\n            'avg': sum(sales)/len(sales)}\n\nmumbai = analyze_region([50000, 62000, 48000], 'Mumbai')",
        "task": "Write grade_score(score) returning 'A'(90+), 'B'(80-89), 'C'(70-79), 'D'(60-69), 'F'(<60). Add a docstring. Test with 5 different values including edge cases.",
        "hint": "def grade_score(score): if score >= 90: return 'A' ... elif score >= 80: return 'B'",
        "solution_clue": "Define function, use if/elif/else, return string, call it 5 times.",
    },
    {
        "id": 5, "module": "python_basics", "order_index": 5,
        "title": "Dictionaries & JSON Thinking",
        "difficulty": "intermediate", "xp_reward": 80,
        "tags": ["dict", "json", "hash", "get", "items"],
        "scenario": "An e-commerce API returns 50,000 products as JSON. Your task: extract price, check stock, compute discounted prices. Data is nested. Some keys are missing. This is real API work.",
        "question": "Why is dict lookup O(1) while list search is O(n)? What does this mean when processing 1 million records?",
        "explanation": "Dicts use hash tables — Python converts the key to a hash, goes directly to that memory slot. No scanning. For 1M records, dict lookup takes ~the same time as 1 record. JSON = nested dicts. All API data, configs, MongoDB docs are dict-structured.",
        "code_example": "product = {'id': 'SKU-001', 'price': 54999.0, 'stock': 23}\nwarranty = product.get('warranty', 'Not specified')  # safe\nprices = {k: v*0.9 for k, v in {'A': 100, 'B': 200}.items()}",
        "task": "Create a student dict with: name, marks (list of 5 scores), grade. Calculate and store average. Use .get() for a missing key. Loop .items() to print all pairs.",
        "hint": "student['avg'] = sum(student['marks']) / len(student['marks'])",
        "solution_clue": "Dict + marks list + calculate avg + .items() loop.",
    },
    {
        "id": 6, "module": "python_basics", "order_index": 6,
        "title": "Error Handling & Production Code",
        "difficulty": "intermediate", "xp_reward": 100,
        "tags": ["try", "except", "errors", "logging", "production"],
        "scenario": "Pipeline runs at 3 AM on 200,000 rows. Row 47,832: price field contains 'N/A'. Pipeline crashes. No output. Data team finds out at 9 AM. Client report is 6 hours late. ₹2 lakh SLA penalty.",
        "question": "What should a production pipeline do with bad data: stop, skip silently, log and skip, or alert and continue? What are the tradeoffs?",
        "explanation": "try/except makes code production-safe. Always catch specific exceptions — not bare except. Always log what failed with enough context. Return None or a default instead of crashing. Never fail silently and never fail noisily without recovery.",
        "code_example": "def safe_parse(value, row_id):\n    try:\n        parsed = float(value)\n        if parsed < 0:\n            raise ValueError('Negative price')\n        return parsed\n    except (ValueError, TypeError) as e:\n        print(f'[ERROR] Row {row_id}: {value!r} → {e}')\n        return None",
        "task": "Write safe_divide(a, b) handling ZeroDivisionError and non-numeric input. Write safe_int(s) converting any string to int or returning 0 on failure. Test both with 3 edge cases each.",
        "hint": "try: return float(a)/float(b) except ZeroDivisionError: return None except ValueError: return None",
        "solution_clue": "Two functions, both with try/except, tested with edge cases.",
    },
]


async def seed_lessons(db: AsyncSession):
    """Seed lessons if table is empty."""
    result = await db.execute(select(Lesson).limit(1))
    if result.scalar_one_or_none():
        return  # already seeded
    for data in LESSON_SEED:
        db.add(Lesson(**data))
    await db.commit()


# ── Schemas ──────────────────────────────────────────────────────────
class ThinkSubmit(BaseModel):
    thinking_text: str
    time_taken_sec: Optional[int] = None

class TaskSubmit(BaseModel):
    code: str
    time_taken_sec: Optional[int] = None
    passed: bool   # client-side Pyodide validation result


# ── Helpers ──────────────────────────────────────────────────────────
def thinking_score(text: str) -> float:
    """Heuristic score 0–100 based on length and quality signals."""
    if not text:
        return 0.0
    length_score = min(60, len(text) / 3)
    specificity  = 20 if any(w in text.lower() for w in ["because","since","due to","when","if","example","specifically"]) else 0
    structure    = 20 if len(text.split()) > 20 else 10
    return min(100.0, length_score + specificity + structure)

def lesson_to_dict(lesson: Lesson, completed: bool = False, attempts: int = 0) -> dict:
    return {
        "id": lesson.id, "module": lesson.module, "order_index": lesson.order_index,
        "title": lesson.title, "difficulty": lesson.difficulty, "xp_reward": lesson.xp_reward,
        "tags": lesson.tags, "scenario": lesson.scenario, "question": lesson.question,
        "task": lesson.task, "hint": lesson.hint, "solution_clue": lesson.solution_clue,
        "completed": completed, "attempts": attempts,
    }

def lesson_detail_dict(lesson: Lesson, progress: Optional[Progress]) -> dict:
    d = lesson_to_dict(lesson, progress.completed if progress else False, progress.attempts if progress else 0)
    d["explanation"]  = lesson.explanation
    d["code_example"] = lesson.code_example
    d["thinking_unlocked"] = progress is not None and progress.thinking_text is not None
    return d


# ── Endpoints ─────────────────────────────────────────────────────────
@router.get("/")
async def list_lessons(
    user: User = Depends(get_current_user),
    db:   AsyncSession = Depends(get_db),
):
    await seed_lessons(db)
    result  = await db.execute(select(Lesson).order_by(Lesson.order_index))
    lessons = result.scalars().all()

    prog_result = await db.execute(select(Progress).where(Progress.user_id == user.id))
    prog_map = {p.lesson_id: p for p in prog_result.scalars().all()}

    return [lesson_to_dict(l, prog_map.get(l.id, Progress()).completed, (prog_map.get(l.id, Progress()).attempts or 0)) for l in lessons]


@router.get("/{lesson_id}")
async def get_lesson(
    lesson_id: int,
    user: User = Depends(get_current_user),
    db:   AsyncSession = Depends(get_db),
):
    await seed_lessons(db)
    result = await db.execute(select(Lesson).where(Lesson.id == lesson_id))
    lesson = result.scalar_one_or_none()
    if not lesson:
        raise HTTPException(404, "Lesson not found")

    prog_res = await db.execute(
        select(Progress).where(Progress.user_id == user.id, Progress.lesson_id == lesson_id)
    )
    progress = prog_res.scalar_one_or_none()
    return lesson_detail_dict(lesson, progress)


@router.post("/{lesson_id}/think")
async def submit_thinking(
    lesson_id: int,
    body: ThinkSubmit,
    user: User = Depends(get_current_user),
    db:   AsyncSession = Depends(get_db),
):
    if len(body.thinking_text.strip()) < 25:
        raise HTTPException(400, "Thinking answer must be at least 25 characters.")

    prog_res = await db.execute(
        select(Progress).where(Progress.user_id == user.id, Progress.lesson_id == lesson_id)
    )
    progress = prog_res.scalar_one_or_none()
    if not progress:
        progress = Progress(user_id=user.id, lesson_id=lesson_id)
        db.add(progress)

    score = thinking_score(body.thinking_text)
    progress.thinking_text  = body.thinking_text
    progress.thinking_score = score
    return {"thinking_score": score, "unlocked": True}


@router.post("/{lesson_id}/submit")
async def submit_task(
    lesson_id: int,
    body: TaskSubmit,
    user: User = Depends(get_current_user),
    db:   AsyncSession = Depends(get_db),
):
    result = await db.execute(select(Lesson).where(Lesson.id == lesson_id))
    lesson = result.scalar_one_or_none()
    if not lesson:
        raise HTTPException(404, "Lesson not found")

    prog_res = await db.execute(
        select(Progress).where(Progress.user_id == user.id, Progress.lesson_id == lesson_id)
    )
    progress = prog_res.scalar_one_or_none()
    if not progress:
        progress = Progress(user_id=user.id, lesson_id=lesson_id)
        db.add(progress)

    progress.attempts += 1
    progress.code_submitted = body.code
    if body.time_taken_sec:
        progress.time_taken_sec = body.time_taken_sec

    xp_awarded = 0
    if body.passed and not progress.completed:
        progress.completed    = True
        progress.completed_at = datetime.now(timezone.utc)
        # Bonus XP for fast completion
        base_xp = lesson.xp_reward
        if body.time_taken_sec and body.time_taken_sec < 600:  # under 10 min
            base_xp = int(base_xp * 1.2)
        if progress.attempts == 1:  # first try bonus
            base_xp = int(base_xp * 1.1)
        xp_awarded = base_xp
        user.xp += xp_awarded
        prev_level = user.level
        user.update_level()
        level_up = user.level > prev_level

        # Update weak topics
        weak = user.weak_topics or []
        if progress.attempts > 3 and lesson.tags:
            for tag in lesson.tags:
                if tag not in weak:
                    weak.append(tag)
        elif progress.attempts <= 2 and lesson.tags:
            for tag in lesson.tags:
                if tag in weak:
                    weak.remove(tag)
        user.weak_topics = weak
    else:
        level_up = False

    return {
        "passed":      body.passed,
        "completed":   progress.completed,
        "xp_awarded":  xp_awarded,
        "total_xp":    user.xp,
        "attempts":    progress.attempts,
        "level_up":    level_up,
        "new_level":   user.level,
    }
