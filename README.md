# DevBrief — AI-Powered Three-Screen Website Development Platform

Full-stack web application that converts incomplete client website descriptions (e.g., *"I need a modern website for my restaurant"*) into structured, confirmed, developer-ready project briefs using **React (Vite) + Tailwind CSS**, **FastAPI**, **MySQL 8.0 (SQLAlchemy ORM)**, and **Google Gemini AI**.

## Quick Start (Windows PowerShell)

### 1. Database (MySQL 8.0)
Open **MySQL Workbench** and execute [`database/schema.sql`](database/schema.sql) (and optionally [`database/seed.sql`](database/seed.sql)).

### 2. Backend (FastAPI)
```powershell
cd backend
Copy-Item .env.example .env
# Edit backend/.env with your DATABASE_URL, JWT_SECRET_KEY, and GEMINI_API_KEY
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```
- API Docs (Swagger UI): `http://127.0.0.1:8000/docs`
- Health Check: `http://127.0.0.1:8000/health`

### 3. Frontend (React + Vite)
```powershell
cd frontend
Copy-Item .env.example .env
npm install
npm run dev
```
- Open: `http://localhost:5173`

### 4. Run Backend Tests
```powershell
cd backend
.\.venv\Scripts\python.exe -m pytest tests/test_unified_api.py -v
```

## AI Configuration Note
Set `GEMINI_API_KEY` in `backend/.env` (from [Google AI Studio](https://aistudio.google.com/)) to enable real Gemini analysis and brief generation. DevBrief **never** silently fakes AI responses — if the key is missing, AI endpoints return a clear `503 AI_NOT_CONFIGURED` message.

## Documentation
- [`documentation/project_architecture.md`](documentation/project_architecture.md)
- [`documentation/API_documentation.md`](documentation/API_documentation.md)
- [`documentation/database_documentation.md`](documentation/database_documentation.md)
- [`database/ER_diagram.md`](database/ER_diagram.md)
