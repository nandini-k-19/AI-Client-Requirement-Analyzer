# DevBrief Backend API

Backend and API integration layer for **DevBrief**, an AI-powered three-screen website development platform (built with FastAPI, Pydantic, SQLAlchemy, REST/JSON).

## Build Status
- [x] Module 1: Project Setup, Config, Health Check & Error Handling
- [x] Module 2: Database Layer & SQLAlchemy Models (Bindu Interface)
- [x] Module 3: Projects & Requirements Intake
- [x] Module 4: AI Integration Client & Requirements Analysis (Hema Interface)
- [x] Module 5: Clarification Questions & Answers
- [x] Module 6: Feature Recommendations & Selection
- [x] Module 7: Structured Project Brief & Revisions
- [x] Module 8: Demo Approval, Request Changes & Team Handoff

## API Endpoints

| Screen | Method & Path | Description |
| :--- | :--- | :--- |
| System | `GET /health` | Liveness check |
| Setup | `POST /projects` | Create project with immutable `original_description` |
| Setup | `GET /projects/{project_id}` | Get project details, client requirements & revisions |
| Setup | `PUT /projects/{project_id}` | Update `title`/`client_name` (forbids `original_description`) |
| Screen 1 | `POST /projects/{project_id}/requirements` | Submit client requirement updates separately |
| Screen 1 | `POST /projects/{project_id}/analyze` | Call Hema's HTTPS AI service; returns `502`/`503`/`504` on errors |
| Screen 1 | `GET /projects/{project_id}/questions` | List AI questions paired with current revision answers |
| Screen 1 | `POST /projects/{project_id}/answers` | Submit client answers (triggers revision after approval) |
| Screen 2 | `GET /projects/{project_id}/features` | List AI-suggested features paired with Yes/No choices |
| Screen 2 | `POST /projects/{project_id}/features/selection` | Save strict boolean Yes/No choices (triggers revision after approval) |
| Screen 3 | `GET /projects/{project_id}/brief` | Retrieve structured 9-field brief JSON for active revision |
| Screen 3 | `PUT /projects/{project_id}/brief` | Create/update structured brief JSON (triggers revision after approval) |
| Screen 3 | `POST /projects/{project_id}/demo/approval` | Explicitly approve & finalize active revision (`approved: true`) |
| Screen 3 | `POST /projects/{project_id}/demo/request-changes` | Log change request & open new revision needing re-approval |

## Business Rules Enforced
- `projects.original_description` is immutable after creation (`PUT /projects/{id}` forbids it with `422`).
- AI suggestions (`ai_analyses`, `clarification_questions`, `suggested_features`) are stored separately from client-confirmed inputs (`client_requirements`, `question_answers`, `feature_selections`).
- Requirements are finalized **only** by `POST /projects/{project_id}/demo/approval` with `"approved": true` and an existing brief.
- Any post-approval edit or `demo/request-changes` freezes the approved revision as history and opens a new draft revision requiring re-approval.
- No invented/mock AI responses exist in `app/`. Test doubles live strictly inside `tests/`.

## Teammate Handoff Notes
- **Vamshi (Frontend/UI):** Use interactive Swagger docs at `http://127.0.0.1:8000/docs`. Set your UI origin in `CORS_ORIGINS`. All errors follow `{"error": {"code", "message", "details"}}`.
- **Hema (AI/NLP):** Implement the HTTPS JSON endpoint matching `app/schemas/ai.py` (`AIAnalysisRequestContract` → `AIAnalysisResponseContract`). Configure `AI_SERVICE_URL`, `AI_API_KEY`, and `AI_TIMEOUT_SECONDS` in `.env`. Failures map strictly to `502` (invalid JSON/contract or unexpected `4xx`), `503` (unset/unreachable/`5xx`), and `504` (timeout).
- **Bindu (Database & Brief):** Models in `app/models/entities.py` use portable types (`String(N)`, `JSON`, UUID strings) ready for SQLite, PostgreSQL, or MySQL via `DATABASE_URL`. Brief schema lives in `app/schemas/brief.py` with all 9 required fields.
- **Keerthan (Security, Testing & Integration):** Secrets stay strictly in environment variables (`.env` is gitignored; commit only `.env.example`). External calls enforce HTTPS and timeouts. Routes accept FastAPI dependencies cleanly so auth middleware/dependencies can be plugged in without refactoring services. Run `python -m pytest -v` to execute all unit and end-to-end tests.

## Database Setup (MySQL 8.0)

1. Open **MySQL Workbench** and create the database:
   ```sql
   CREATE DATABASE IF NOT EXISTS devbrief
     CHARACTER SET utf8mb4
     COLLATE utf8mb4_unicode_ci;
   ```
2. Update `DATABASE_URL` in `backend/.env` with your local MySQL password (never commit `.env`):
   ```env
   DATABASE_URL=mysql+pymysql://root:YOUR_MYSQL_PASSWORD@127.0.0.1:3306/devbrief?charset=utf8mb4
   ```
   *(Tip: if your password contains special characters like `@`, `:`, `/`, or `#`, URL-encode them — e.g., `@` → `%40`.)*
3. Start the server; FastAPI automatically creates all 10 tables on startup.
4. Check `GET http://127.0.0.1:8000/health` and confirm `"database": {"dialect": "mysql", "connected": true, "status": "ok"}`.

## Local Setup & Run (Windows PowerShell)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Run tests:
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest -v
```
