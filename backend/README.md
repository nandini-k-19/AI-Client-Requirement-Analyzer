# DevBrief Backend API

Unified FastAPI backend powering **DevBrief** — with JWT authentication, role-based access control, MySQL 8.0 persistence via SQLAlchemy 2.x, real **Google Gemini AI** integration, PDF brief export, safe Demo Preview generation, dynamic AI chat, and cross-screen synchronization.

## Features
- **Auth & Security:** Registration, login, profile, forgot/reset password (SHA-256 hashed single-use tokens), `bcrypt` hashing, JWT auth, CORS allowlist, and ownership guards.
- **Screen 1 (`routes/screen1.py`):** Requirements CRUD, Gemini AI gap analysis (Confirmed/Missing/Unclear/Conflicting), non-repeating clarification questions, answers, and explicit confirmation.
- **Screen 2 (`routes/screen2.py`):** AI feature recommendations, custom features, YES/NO selection, inline edits (name/description/priority), deletion, and requesting additional AI suggestions without overwriting prior choices.
- **Screen 3 (`routes/screen3.py`):** Versioned 11-section brief generation/editing, ReportLab PDF export, safe structured Demo Preview, demo approval, and change requests.
- **Sync & AI Chat (`routes/sync.py`):** `GET /sync-status`, `POST /chat` (proposes explicit actions — never auto-mutates DB), and `POST /sync-update` (new brief version + approval reset).

## Key Business Rules
- `projects.original_description` is immutable after creation.
- AI suggestions are stored separately from client-confirmed inputs.
- No fake/mock AI responses exist in `app/`; missing/invalid/timed-out Gemini calls return `503`/`502`/`504`. Test doubles live strictly inside `tests/`.
- Any post-approval change to requirements, answers, features, or brief content resets approval and logs a revision.

## Local Setup & Run (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Edit .env with your DATABASE_URL (devbrief_db), JWT_SECRET_KEY, and GEMINI_API_KEY
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

- **Swagger UI:** `http://127.0.0.1:8000/docs`
- **Health Check:** `http://127.0.0.1:8000/health`

## Testing

```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```

See the full endpoint list in [`../documentation/API_documentation.md`](../documentation/API_documentation.md).
