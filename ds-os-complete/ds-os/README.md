# Discipline Data Science OS

> **No passive learning. No shortcuts. Every lesson forces action.**

A full-stack forced-execution learning system for data science.
Built with FastAPI · React · Zustand · Pyodide · PostgreSQL.

---

## What This Is

Most learning platforms let you watch → click next → forget.
This system makes that impossible.

Every lesson follows a locked cycle:
1. **Observe** — Real-world scenario presented first
2. **Think** — You must write a prediction (min 25 chars) before explanation unlocks
3. **Explain** — Concept explained (max 5–6 lines, no padding)
4. **Do** — Write actual Python code. Runs via Pyodide in-browser
5. **Validate** — Task must pass. Next lesson stays locked until it does

---

## Architecture

```
ds-os/
├── backend/                  # FastAPI + SQLAlchemy + SQLite/PostgreSQL
│   ├── main.py               # App entry, CORS, router mounting
│   ├── core/
│   │   ├── database.py       # Async SQLAlchemy engine + session
│   │   ├── security.py       # JWT, bcrypt
│   │   └── deps.py           # get_current_user dependency
│   ├── models/
│   │   ├── user.py           # User (xp, streak, level, weak_topics)
│   │   ├── lesson.py         # Lesson (seeded curriculum)
│   │   ├── progress.py       # Progress + SessionLog
│   │   └── session_log.py    # Re-export
│   ├── routers/
│   │   ├── auth.py           # /register, /login, /me
│   │   ├── lessons.py        # /lessons, /:id, /:id/think, /:id/submit
│   │   ├── progress.py       # /progress
│   │   ├── xp.py             # /xp/award
│   │   └── analytics.py      # /analytics/insights, /session/start|end
│   ├── tests/
│   │   └── test_api.py       # Full pytest-asyncio test suite
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
│
├── frontend/                 # React 18 + Vite + Zustand
│   ├── src/
│   │   ├── App.jsx           # Router setup, Pyodide loader
│   │   ├── store/index.js    # Zustand — user, lessons, XP, Pyodide
│   │   ├── hooks/
│   │   │   ├── api.js        # Axios instance with interceptors
│   │   │   └── usePyodide.js # Pyodide loader + runCode()
│   │   ├── components/
│   │   │   └── Layout.jsx    # Sidebar, nav, XP bar, streak
│   │   ├── pages/
│   │   │   ├── AuthPage.jsx  # Login / Register
│   │   │   ├── Dashboard.jsx # Stats, module grid, quick REPL
│   │   │   ├── LessonsPage.jsx # Lesson list with lock logic
│   │   │   ├── LessonPage.jsx  # Full think → explain → task flow
│   │   │   ├── PracticePage.jsx # MCQ, Debug, Fill
│   │   │   ├── ProjectsPage.jsx # Sandbox with real data
│   │   │   ├── AnalyticsPage.jsx # Heatmap, skill map, insights
│   │   │   ├── REPLPage.jsx  # Full Python REPL with snippets
│   │   │   └── RealLifePage.jsx # Personal expense analysis
│   │   └── styles/global.css # CSS variables, all base styles
│   ├── index.html
│   ├── vite.config.js
│   ├── package.json
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vercel.json
│
├── docker-compose.yml        # Full stack: db + backend + frontend
├── render.yaml               # One-click Render.com deployment
└── .github/workflows/ci.yml  # GitHub Actions CI/CD
```

---

## Database Schema

### User
| Column | Type | Notes |
|--------|------|-------|
| id | int PK | |
| email | str unique | |
| name | str | |
| hashed_pw | str | bcrypt |
| xp | int | total XP earned |
| streak | int | consecutive days |
| level | int | computed from xp/300 |
| weak_topics | JSON | auto-updated on failures |
| penalty_mode | bool | optional hard penalties |
| last_active | datetime | for streak calculation |

### Lesson (seeded)
| Column | Type | Notes |
|--------|------|-------|
| id | int PK | |
| module | str | e.g. "python_basics" |
| title | str | |
| scenario | text | real-world context |
| question | text | think-first prompt |
| explanation | text | max 5–6 line concept |
| code_example | text | |
| task | text | what user must do |
| hint | text | shown after 2 attempts |
| solution_clue | text | shown on wrong answer |
| xp_reward | int | base XP for completion |
| difficulty | str | beginner/intermediate |

### Progress
| Column | Type | Notes |
|--------|------|-------|
| user_id | FK | |
| lesson_id | FK | |
| completed | bool | |
| attempts | int | incremented on each submit |
| time_taken_sec | int | measured by client |
| thinking_score | float | 0–100 heuristic |
| thinking_text | text | stored for analytics |
| code_submitted | text | last submitted code |

### SessionLog
| Column | Type | Notes |
|--------|------|-------|
| user_id | FK | |
| started_at | datetime | |
| ended_at | datetime | |
| duration_sec | int | |
| xp_earned | int | |
| lessons_touched | JSON | list of lesson IDs |

---

## API Endpoints

### Auth
```
POST /api/auth/register    { name, email, password } → { token, user }
POST /api/auth/login       form: username, password  → { token, user }
GET  /api/auth/me          Bearer → user object
PATCH /api/auth/settings   { penalty_mode, name }
```

### Lessons
```
GET  /api/lessons/              → list (with completion status)
GET  /api/lessons/:id           → lesson detail + explanation
POST /api/lessons/:id/think     { thinking_text } → { score, unlocked }
POST /api/lessons/:id/submit    { code, passed, time_taken_sec } → { xp_awarded, level_up }
```

### Progress / XP / Analytics
```
GET  /api/progress/             → completion stats, weak topics
POST /api/xp/award              { amount, reason } → { total_xp, level_up }
GET  /api/analytics/insights    → heatmap, skill_map, discipline_index
POST /api/analytics/session/start
POST /api/analytics/session/end
```

---

## XP System

| Action | XP |
|--------|-----|
| Lesson 1 (intro) | 50 |
| Lessons 2–5 | 60–80 |
| Lesson 6 (errors) | 100 |
| First-try bonus | +10% |
| Fast completion (<10 min) | +20% |
| MCQ quiz mastery (4+/5) | +30 |
| Debug challenge | +25 |
| Fill logic | +20 |

**Levels:** Every 300 XP = 1 level. Names: Novice → Apprentice → Analyst → Practitioner → Expert → Master → Legend

---

## Setup: Local Development

### Prerequisites
- Python 3.11+
- Node.js 20+
- (Optional) Docker + Docker Compose

### Option A — Docker Compose (recommended)

```bash
git clone https://github.com/yourname/discipline-ds-os
cd discipline-ds-os

# Start everything (PostgreSQL + FastAPI + React)
docker-compose up --build

# App: http://localhost:3000
# API: http://localhost:8000
# API docs: http://localhost:8000/docs
```

### Option B — Manual (SQLite, no Docker needed)

**Backend:**
```bash
cd backend
python -m venv venv
source venv/bin/activate          # Windows: venv\Scripts\activate
pip install -r requirements.txt

cp .env.example .env              # SQLite is the default — no DB setup needed
python main.py

# API running at http://localhost:8000
# Swagger UI at http://localhost:8000/docs
```

**Frontend:**
```bash
cd frontend
npm install
npm run dev

# App running at http://localhost:5173
# Vite proxies /api → http://localhost:8000 automatically
```

### Running Tests
```bash
cd backend
pip install pytest pytest-asyncio httpx
pytest tests/ -v
```

---

## Deployment

### Option A — Render.com (recommended, free tier)

1. Push code to GitHub
2. Go to [render.com](https://render.com) → New → Blueprint
3. Connect your repo
4. Render reads `render.yaml` and deploys both services + PostgreSQL automatically
5. Add `RENDER_DEPLOY_HOOK_BACKEND` and `RENDER_DEPLOY_HOOK_FRONTEND` to GitHub secrets for auto-deploy on push

**Free tier note:** Render free instances spin down after 15 min of inactivity. Upgrade to Starter ($7/mo) for always-on.

### Option B — Vercel (frontend) + Render (backend)

**Backend on Render:**
```
Service type: Web Service
Build command: pip install -r requirements.txt
Start command: uvicorn main:app --host 0.0.0.0 --port $PORT
Root directory: backend
```

**Frontend on Vercel:**
```bash
cd frontend
npx vercel

# Set env var: VITE_API_URL = https://your-backend.onrender.com/api
```

### Option C — Railway

```bash
# Install Railway CLI
npm install -g @railway/cli
railway login

cd ds-os
railway init
railway add --database postgresql
railway up
```

---

## Environment Variables

### Backend
| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `DATABASE_URL` | No | SQLite | PostgreSQL URL for production |
| `SECRET_KEY` | **Yes in prod** | dev key | JWT signing secret (min 32 chars) |
| `TOKEN_EXPIRE_MINUTES` | No | 10080 | JWT expiry (7 days) |
| `DEBUG` | No | false | Enable SQL query logging |

### Frontend
| Variable | No | Description |
|----------|----|-------------|
| `VITE_API_URL` | No | Backend URL (default: `/api` via Vite proxy) |

---

## Next Improvements (Roadmap)

### Phase 2 — Data Analysis Module
- [ ] 8 new lessons: Pandas, NumPy, real CSV datasets
- [ ] Messy dataset generator for projects
- [ ] Pandas DataFrame visualizer in-browser

### Phase 3 — Statistics Module
- [ ] Distributions, hypothesis testing, p-values
- [ ] Interactive probability visualizations
- [ ] Statistical intuition builder

### Phase 4 — ML Module
- [ ] sklearn in Pyodide
- [ ] Train models in-browser
- [ ] Model evaluation dashboards

### Phase 5 — Advanced Features
- [ ] Spaced repetition — auto-redirect to weak lessons
- [ ] Timer lock mode — can't skip until minimum time spent
- [ ] Peer comparison — leaderboard (opt-in)
- [ ] AI code reviewer — GPT feedback on submitted code
- [ ] Mobile app (React Native)
- [ ] Offline mode (PWA + IndexedDB)
- [ ] Mentor mode — request review from real humans

### Phase 6 — Discipline Engine
- [ ] Penalty mode — wrong answers cost XP
- [ ] Streak recovery tasks
- [ ] Calendar blocking — integrates with Google Calendar
- [ ] Daily email report: "You studied 0 minutes yesterday"

---

## Tech Stack

| Layer | Tech | Why |
|-------|------|-----|
| Backend | FastAPI | Async, typed, auto-docs |
| ORM | SQLAlchemy 2.0 async | Production-grade, type-safe |
| Auth | JWT + bcrypt | Stateless, standard |
| DB (dev) | SQLite | Zero setup |
| DB (prod) | PostgreSQL | Scale, reliability |
| Frontend | React 18 + Vite | Fast HMR, small bundle |
| State | Zustand | Minimal, no boilerplate |
| Python exec | Pyodide | Real Python in browser, no server |
| HTTP | Axios | Interceptors for auth |
| Routing | React Router v6 | File-based feel |
| CI/CD | GitHub Actions | Free, reliable |
| Deploy | Render / Vercel | Free tier, easy |

---

## Philosophy

This is built on one principle: **knowledge without execution is worthless**.

Every design decision enforces this:
- Explanation is **locked** behind your own thinking
- Next lesson is **locked** until you solve the task
- XP rewards **speed and accuracy**, not just completion
- Behavior analytics show you **where you actually struggle**
- Projects use **real messy data** — not clean toy datasets

The system is designed to be slightly uncomfortable. That discomfort is the learning.

---

## License

MIT. Build on it. Make it better. Ship it.
