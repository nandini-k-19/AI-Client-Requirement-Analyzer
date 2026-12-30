# DevBrief Project Architecture

```mermaid
flowchart LR
    UI["React (Vite) + Tailwind CSS\nfrontend/"] -->|REST + Bearer JWT| API["FastAPI Backend\nbackend/"]
    API -->|HTTPS + JSON + Pydantic| AI["Google Gemini API\n(Real LLM Calls)"]
    API -->|SQLAlchemy 2.x ORM| DB["MySQL 8.0\n(devbrief_db — 9 tables)"]
    API -->|ReportLab| PDF["PDF Brief Export"]
```

## Layers
- **Frontend (`frontend/src/`):** Landing Page, JWT Auth (Client & Developer roles), Dashboard, and the unified Three-Screen Project Workspace (`ProjectWorkspace.jsx`). Communicates strictly through `src/services/api.js`. Never embeds AI or DB keys.
- **Backend (`backend/app/`):** FastAPI entry point (`main.py`), JWT & role-based ownership guards (`utils/security.py`), Gemini AI client with retry & strict Pydantic validation (`ai/gemini_client.py`), PDF exporter (`services/pdf_service.py`), safe Demo Preview builder (`services/demo_preview_service.py`), and routers (`auth.py`, `projects_api.py`, `screen1.py`, `screen2.py`, `screen3.py`).
- **Database (`database/`):** Unified 9-table MySQL 8.0 schema (`schema.sql`), sample seed (`seed.sql`), and ER diagram (`ER_diagram.md`).

## Security
- Passwords hashed with `bcrypt`.
- Stateless JWT authentication with role checks (`client` owns/edits projects; `developer` has read-only access strictly to approved briefs).
- All AI responses validated with Pydantic before persisting; no raw script execution in Demo Preview.
- Secrets stay exclusively in `.env` files (gitignored).
