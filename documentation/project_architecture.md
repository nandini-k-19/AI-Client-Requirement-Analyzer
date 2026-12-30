# DevBrief Project Architecture

## System Overview

```mermaid
flowchart LR
    UI["React 18 + Vite 6 + Tailwind CSS\nfrontend/"] -->|REST + Bearer JWT| API["FastAPI Backend\nbackend/"]
    API -->|HTTPS + JSON + Pydantic v2| AI["Google Gemini API\n(Real LLM Calls)"]
    API -->|SQLAlchemy 2.x ORM| DB["MySQL 8.0\n(devbrief_db — 9 tables)"]
    API -->|ReportLab| PDF["PDF Brief Export"]
```

## Cross-Screen Synchronization Flow

```mermaid
flowchart TD
    S1["Screen 1: Requirements & Q&A"] -->|Changes logged in project_revisions| SYNC["GET /sync-status"]
    S2["Screen 2: Feature Decisions"] -->|Changes logged in project_revisions| SYNC
    CHAT["ProjectAIChat (Screens 1–3)"] -->|Proposed actions only| APPLY["Explicit User Apply"]
    APPLY --> S1
    APPLY --> S2
    APPLY --> UPDATE["POST /sync-update"]
    SYNC -->|features_affected| S2
    SYNC -->|brief_outdated / demo_outdated / approval_was_reset| S3["Screen 3: Brief & Demo"]
    UPDATE -->|New brief version, approval reset| S3
```

## Layer Responsibilities

### 1. Frontend (`frontend/src/`)
- **Routing & Auth:** `App.jsx` and `context/AuthContext.jsx` manage JWT session state and role-aware navigation.
- **Pages:** `LandingPage.jsx`, `AuthPage.jsx` (login/register/forgot/reset), `UnifiedDashboard.jsx`, and `ProjectWorkspace.jsx` (all three synchronized screens).
- **Reusable Components:**
  - `components/InteractiveDemoPreview.jsx` — safe structured website preview (e.g., interactive restaurant table reservation form).
  - `components/ProjectAIChat.jsx` — slide-out AI assistant persisted per project in `localStorage`, requiring explicit **Apply** or **Dismiss** clicks for every proposed mutation.
- **API Client:** `services/api.js` is the single HTTP client communicating with FastAPI; it stores only the JWT token and never embeds AI or DB credentials.
- **Preserved Module:** `frontend/ai/` contains a standalone AI/NLP module merged earlier from PR #1; the live application uses `backend/app/ai/gemini_client.py`.

### 2. Backend (`backend/app/`)
- **`main.py`** — FastAPI app factory, CORS allowlist from env, standardized exception handlers, `/health` endpoint, and router registration.
- **`routes/`** — Modular API routers:
  - `auth.py` — Register, login, profile, forgot/reset password.
  - `projects_api.py` — Project CRUD with immutable `original_description`.
  - `screen1.py` — Requirements CRUD, Gemini analysis, dynamic questions, answers, confirmation.
  - `screen2.py` — Feature listing, custom features, edits, deletion, additional AI recommendations.
  - `screen3.py` — Versioned brief generation/editing, PDF export, demo preview, approvals, change requests.
  - `sync.py` — Cross-screen impact detection (`/sync-status`), AI chat (`/chat`), and doc/demo refresh (`/sync-update`).
- **`ai/gemini_client.py`** — Typed Gemini REST client with timeout, retry, and strict Pydantic v2 validation (`AIAnalysisResult`, `AIBriefResult`, `AIFeatureRecommendationsResult`, `AIChatResult`).
- **`services/`** — `pdf_service.py` (ReportLab), `demo_preview_service.py`, and `revision_log.py`.
- **`utils/`** — `config.py` (Pydantic Settings), `exceptions.py` (standard error envelope), `security.py` (bcrypt, JWT, reset token hashing, role/ownership guards).

### 3. Database (`database/`)
- Single shared **MySQL 8.0** database (`devbrief_db`, 9 normalized tables).
- `schema.sql`, `seed.sql`, and `ER_diagram.md` serve as the source of truth for database setup.

## Security Model
- **Password Hashing:** `bcrypt` via `utils/security.py`.
- **Stateless Auth:** Bearer JWT tokens signed with `JWT_SECRET_KEY` from environment variables.
- **Authorization:** Every project route verifies ownership (`client`) or explicit approval status (`developer`, strictly read-only).
- **Safe Demo Rendering:** Demo previews render structured JSON via React components — never raw HTML or AI-generated scripts.
- **Secret Hygiene:** All credentials reside exclusively in gitignored `.env` files.
