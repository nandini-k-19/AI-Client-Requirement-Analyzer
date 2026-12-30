# DevBrief — AI-Powered Three-Screen Website Development Platform

> **Turn unclear client ideas into confirmed, versioned, developer-ready project briefs — with dynamic AI chat and cross-screen synchronization.**

DevBrief is a full-stack hackathon platform built with **React 18 + Vite 6 + Tailwind CSS 3**, **FastAPI**, **MySQL 8.0 (SQLAlchemy ORM)**, and **Google Gemini AI**. Clients often provide incomplete descriptions such as *"I need a modern website for my restaurant"* without specifying ordering, reservations, payments, user roles, or admin tools. DevBrief guides the project through three synchronized screens — preserving the original client message, tracking every revision, and requiring explicit approval before developer handoff.

---

## Key Features

### Role-Based Workspace & Authentication
- Secure registration, login, and profile endpoints with **bcrypt** password hashing and **JWT** authentication.
- **Client** role: create, edit, analyze, manage requirements/features/briefs, approve demos, and request changes on their own projects.
- **Developer** role: read-only access strictly to explicitly approved project briefs and demos.
- **Forgot / Reset Password** endpoints using SHA-256 hashed, time-limited, single-use reset tokens with anti-enumeration responses.

### Three Synchronized Application Screens
1. **Screen 1 — Requirements & AI Analysis**
   - Stores the original client description immutably (`original_description`).
   - Calls real **Google Gemini AI** to classify requirements into **Confirmed**, **Missing**, **Unclear**, and **Conflicting**.
   - Generates dynamic clarification questions keyed by `question_key` so answered questions are never repeated.
   - Add, edit, and delete individual requirements at any stage, submit answers, and explicitly confirm requirements.
2. **Screen 2 — Feature Recommendations**
   - Displays AI-suggested features tailored to the project category with **YES / NO** selection.
   - Add custom features, **edit** name/description/priority, **delete** unwanted features, and **Request More AI Suggestions** (skips duplicates and preserves existing Yes/No choices).
   - Displays an amber **Impact Alert** banner whenever Screen 1 requirements change after feature review.
3. **Screen 3 — Project Brief, PDF & Demo Approval**
   - Generates an editable, versioned **11-section** project brief (`title`, `overview`, `problem_statement`, `objectives`, `functional_requirements`, `non_functional_requirements`, `user_roles`, `website_pages`, `ui_ux_requirements`, `technical_requirements`, `scope`).
   - Saves edits as new versions, exports formatted **PDF** briefs (`ReportLab`), and renders a safe, interactive **Demo Preview** (no raw script execution).
   - Flags outdated brief/demo sections whenever requirements or features change, provides an **Update Documentation & Demo** button, preserves prior brief versions, and resets prior approval until explicitly re-approved.

### Persistent Cross-Screen AI Chat (`ProjectAIChat`)
- Available as a slide-out assistant drawer across **Screens 1, 2, and 3**.
- Per-project chat history persisted in `localStorage` (`devbrief_chat_<projectId>`).
- Screen-aware quick prompts and full live project context sent to Gemini.
- **Never auto-applies changes:** every AI mutation is returned as a structured proposed action with explicit **Apply** and **Dismiss** buttons.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, Vite 6, Tailwind CSS 3, React Router DOM 7, Lucide React |
| **Backend** | Python 3, FastAPI, Pydantic v2, SQLAlchemy 2.x, ReportLab, HTTPX |
| **Database** | MySQL 8.0 (`devbrief_db`, 9 normalized tables via PyMySQL) |
| **AI / NLP** | Google Gemini REST API (`gemini-flash-lite-latest` by default) with retry & Pydantic validation |
| **Auth & Security** | JWT (`PyJWT`), `bcrypt`, CORS allowlist, role & ownership guards |
| **Testing** | Pytest (backend), Vitest + React Testing Library (frontend) |

---

## Architecture Overview

```mermaid
flowchart LR
    UI["React (Vite) + Tailwind CSS\nfrontend/"] -->|REST + Bearer JWT| API["FastAPI Backend\nbackend/"]
    API -->|HTTPS + JSON + Pydantic| AI["Google Gemini API\n(Real LLM Calls)"]
    API -->|SQLAlchemy 2.x ORM| DB["MySQL 8.0\n(devbrief_db — 9 tables)"]
    API -->|ReportLab| PDF["PDF Brief Export"]
```

Read the detailed docs:
- [Project Architecture](documentation/project_architecture.md)
- [API Documentation](documentation/API_documentation.md)
- [Database Documentation](documentation/database_documentation.md)
- [Database ER Diagram](database/ER_diagram.md)

---

## Monorepo Structure

```text
devbrief/
├── frontend/                  # React 18 + Vite 6 + Tailwind CSS 3 web app
│   ├── src/
│   │   ├── components/        # InteractiveDemoPreview, ProjectAIChat
│   │   ├── context/           # AuthContext (JWT session state)
│   │   ├── pages/             # LandingPage, AuthPage, UnifiedDashboard, ProjectWorkspace
│   │   ├── services/          # api.js (REST client wired to FastAPI)
│   │   ├── styles/            # Tailwind CSS entry & theme styles
│   │   └── test/              # Vitest + Testing Library tests
│   ├── ai/                    # Preserved standalone AI/NLP module from PR #1 (not used by live runtime)
│   ├── .env.example
│   ├── package.json
│   └── README.md
├── backend/                   # Unified FastAPI REST API + Gemini AI client
│   ├── app/
│   │   ├── ai/                # gemini_client.py (analysis, brief, feature suggestions, chat)
│   │   ├── database/          # SQLAlchemy engine & session management
│   │   ├── models/            # 9-table ORM entities
│   │   ├── routes/            # auth, projects_api, screen1, screen2, screen3, sync
│   │   ├── schemas/           # Pydantic v2 request/response contracts
│   │   ├── services/          # pdf_service, demo_preview_service, revision_log
│   │   ├── utils/             # config, exceptions, security (bcrypt, JWT, ownership guards)
│   │   └── main.py            # FastAPI entry point, CORS, error handlers, /health
│   ├── tests/                 # Pytest unit & end-to-end API tests
│   ├── .env.example
│   ├── requirements.txt
│   └── README.md
├── database/                  # MySQL 8.0 DDL, seed data & ER diagram
│   ├── schema.sql
│   ├── seed.sql
│   └── ER_diagram.md
├── documentation/             # Architecture, API, and database documentation
│   ├── project_architecture.md
│   ├── API_documentation.md
│   └── database_documentation.md
├── .gitignore
└── README.md
```

---

## Local Setup & Quick Start (Windows PowerShell)

### Prerequisites
- **Python 3.11+** (tested with Python 3.14)
- **Node.js 18+** & **npm**
- **MySQL 8.0** + MySQL Workbench
- **Google Gemini API Key** from [Google AI Studio](https://aistudio.google.com/)

### 1. Database Setup (MySQL 8.0)
Open **MySQL Workbench** and run:
1. [`database/schema.sql`](database/schema.sql) — creates the `devbrief_db` database and all 9 tables.
2. *(Optional)* [`database/seed.sql`](database/seed.sql) — inserts sample project data.

### 2. Backend Setup (FastAPI)
```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
Copy-Item .env.example .env
# Edit backend/.env with your MySQL DATABASE_URL, strong JWT_SECRET_KEY, and GEMINI_API_KEY
.\.venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
- **Swagger UI:** `http://127.0.0.1:8000/docs`
- **Health Check:** `http://127.0.0.1:8000/health`

> If your MySQL password contains special characters (such as `@`, `:`, `/`, or `#`), URL-encode them in `DATABASE_URL` (for example, `@` → `%40`).

### 3. Frontend Setup (React + Vite)
```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev -- --host 127.0.0.1 --port 5173
```
- **App URL:** `http://127.0.0.1:5173`

---

## Environment Variables

Copy `.env.example` → `.env` in both `backend/` and `frontend/`. **Never commit real `.env` files.**

| File | Variable | Purpose |
| :--- | :--- | :--- |
| `backend/.env` | `DATABASE_URL` | MySQL 8.0 SQLAlchemy URL (`mysql+pymysql://...`) |
| `backend/.env` | `JWT_SECRET_KEY` | Strong random secret (32+ chars) for JWT signing |
| `backend/.env` | `JWT_ALGORITHM` | JWT algorithm (`HS256`) |
| `backend/.env` | `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | Token TTL in minutes (default `1440`) |
| `backend/.env` | `CORS_ORIGINS` | Comma-separated allowed frontend origins |
| `backend/.env` | `GEMINI_API_KEY` | Google Gemini API key (leave blank only to disable AI) |
| `backend/.env` | `GEMINI_MODEL` | Model name (default `gemini-flash-lite-latest`) |
| `backend/.env` | `AI_TIMEOUT_SECONDS` | External AI HTTP timeout (default `30`) |
| `backend/.env` | `AI_MAX_RETRIES` | Retry count on transient/invalid AI JSON responses |
| `frontend/.env` | `VITE_API_BASE_URL` | Base URL of FastAPI backend (`http://127.0.0.1:8000`) |

> **No fake AI fallbacks:** If `GEMINI_API_KEY` is missing or Gemini returns invalid JSON / times out, DevBrief returns clear HTTP `503`, `502`, or `504` errors — never invented responses. Test doubles live strictly inside `tests/`.

---

## Running Tests & Production Build

```powershell
# Backend tests (SQLite in-memory/temp DB + mocked HTTP transport)
cd backend
.\.venv\Scripts\python.exe -m pytest -v

# Frontend tests & production build
cd frontend
npm test
npm run build
```

---

## Security Highlights
- Secrets stored exclusively in gitignored `.env` files; only `.env.example` templates are committed.
- Passwords hashed with `bcrypt`; password reset tokens stored as SHA-256 hashes with expiry.
- Ownership checks enforce that clients access only their own projects and developers view only explicitly approved briefs.
- Demo Preview renders structured JSON safely — no raw AI-generated scripts are executed.
- All AI JSON responses are validated with Pydantic v2 before persisting.

---

## Core Business Rules
1. `projects.original_description` is **immutable** after creation.
2. AI suggestions are stored **separately** from client-confirmed requirements and decisions.
3. Requirements and demos are finalized **only** after explicit client approval.
4. Any change to requirements, answers, features, or brief content after approval **resets approval** and creates a new version/revision needing re-approval.
5. Note on `POST /auth/forgot-password`: reset tokens are hashed and validated end-to-end; connect an SMTP/email provider to deliver reset links in production.

---

## Deployment (Vercel + Render + Railway MySQL)
Ready-to-use deployment manifests are included:
- **Frontend (Vercel):** [`frontend/vercel.json`](frontend/vercel.json) (Vite build + SPA refresh rewrites + security headers)
- **Backend (Render):** [`render.yaml`](render.yaml) & [`backend/runtime.txt`](backend/runtime.txt) (Python `3.12.8`, Uvicorn, `/health` check)
- **Database (Railway MySQL):** Automatic `mysql://` → `mysql+pymysql://` + `charset=utf8mb4` URL normalization in `backend/app/utils/config.py`
- **Step-by-Step Guide:** [`documentation/deployment_guide.md`](documentation/deployment_guide.md)

| Service | Platform | Status |
| :--- | :--- | :--- |
| Frontend | Vercel | Ready to deploy *(awaiting account connection)* |
| Backend API | Render | Ready to deploy *(awaiting account connection)* |
| MySQL Database | Railway | Ready to deploy *(awaiting account connection)* |

---

## License & Credits
Released under the [MIT License](LICENSE). Built by the **DevBrief Team** for hackathon evaluation and portfolio presentation.
