# DevBrief Production Deployment Guide

Architecture: **Vercel** (React/Vite Frontend) → **Render** (FastAPI Backend + Gemini AI) → **Railway** (MySQL 8.0 Database)

> Never commit real `.env` files, API keys, or database passwords. Configure all secrets strictly inside each platform's dashboard.

---

## Step 1 — Push Repository to GitHub
Make sure your latest local commits are pushed to GitHub:
```powershell
git push origin main
```

---

## Step 2 — Provision Cloud MySQL on Railway
1. Sign in to [Railway](https://railway.app/) and create a **New Project → Database → Add MySQL**.
2. Open the MySQL service → **Variables** and copy the public connection URL (`MYSQL_PUBLIC_URL` or `DATABASE_URL`).
   - Note: Railway typically uses the `mysql://...` scheme. DevBrief automatically normalizes `mysql://` → `mysql+pymysql://` and appends `charset=utf8mb4` at startup!
   - Never delete or modify your local MySQL `devbrief_db` database.
3. **Create the 9 tables:**
   - **Option A (automatic on first Render boot):** FastAPI runs `init_db()` on startup via SQLAlchemy (`Base.metadata.create_all`) and creates all 9 tables directly inside the database specified in `DATABASE_URL`.
   - **Option B (SQL import):** Export your local schema only (without touching local data):
     ```powershell
     mysqldump -u root -p --no-data --routines --triggers devbrief_db > devbrief_schema_export.sql
     ```
     Then import the schema into your Railway MySQL database (or run `database/schema.sql`, adjusting the `USE` line if Railway's database is named `railway`).
   - Do **not** commit any `.sql` dump containing real user data or passwords.

---

## Step 3 — Deploy FastAPI Backend on Render
1. Sign in to [Render](https://render.com/) and choose **New → Blueprint**, connecting this GitHub repository (it automatically detects [`render.yaml`](../render.yaml)).
   - Alternatively, create a **New → Web Service** with:
     - **Root Directory:** `backend`
     - **Runtime:** Python (`3.12.8`, pinned in `backend/runtime.txt`)
     - **Build Command:** `pip install -r requirements.txt`
     - **Start Command:** `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
     - **Health Check Path:** `/health`
2. Set these environment variables in Render (**Environment** tab):
   | Variable | Value |
   | :--- | :--- |
   | `APP_ENV` | `production` |
   | `APP_DEBUG` | `false` |
   | `DATABASE_URL` | Your Railway `MYSQL_PUBLIC_URL` (e.g. `mysql://root:...@...proxy.rlwy.net:PORT/railway`) |
   | `GEMINI_API_KEY` | Your Google AI Studio Gemini API key |
   | `GEMINI_MODEL` | `gemini-flash-lite-latest` |
   | `JWT_SECRET_KEY` | Auto-generated strong random 32+ char string |
   | `JWT_ALGORITHM` | `HS256` |
   | `JWT_ACCESS_TOKEN_EXPIRE_MINUTES` | `1440` |
   | `FRONTEND_URL` | Your deployed Vercel URL (e.g. `https://devbrief.vercel.app`) |
   | `CORS_ORIGINS` | Same deployed Vercel URL (comma-separated if multiple domains) |
3. Verify live backend:
   - `https://<your-render-service>.onrender.com/health` → expect `"status": "ok"`, `"dialect": "mysql"`, `"connected": true`, `"ai_configured": true`.
   - `https://<your-render-service>.onrender.com/docs` → Swagger UI loads.
   - `https://<your-render-service>.onrender.com/openapi.json` → schema JSON loads.

---

## Step 4 — Deploy React + Vite Frontend on Vercel
1. Sign in to [Vercel](https://vercel.com/) and click **Add New → Project**, importing this GitHub repository.
2. Configure:
   - **Root Directory:** `frontend`
   - **Framework Preset:** Vite (also configured in [`frontend/vercel.json`](../frontend/vercel.json), including SPA fallback rewrites for React Router refresh!)
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
3. Add environment variable in Vercel:
   | Variable | Value |
   | :--- | :--- |
   | `VITE_API_BASE_URL` | `https://<your-render-service>.onrender.com` *(no trailing slash)* |
4. Deploy. (In production builds, DevBrief will **never** fall back to `http://127.0.0.1:8000` if `VITE_API_BASE_URL` is missing.)
5. If Vercel assigns a custom/different URL than expected, update `FRONTEND_URL` and `CORS_ORIGINS` on Render and redeploy/restart the backend.

---

## Step 5 — Post-Deployment Production Checklist
1. Open the Vercel frontend URL and refresh `/dashboard` and `/projects/<id>` (confirm no 404).
2. Confirm `/health` reports `mysql`, `connected: true`, `ai_configured: true`.
3. Register a **Client** account and a **Developer** account; confirm login & JWT persistence.
4. Create a project → run **Screen 1 AI Analysis** → confirm **Confirmed / Missing / Unclear / Conflicting** groups & clarification questions.
5. On **Screen 2**, test YES/NO, custom feature, edit/delete, **Request More AI Suggestions**, and Impact Alert.
6. Test **AI Chat** across Screens 1–3 (verify Apply / Dismiss and `localStorage` persistence).
7. On **Screen 3**, generate brief → download **PDF** → preview interactive demo → approve → verify **Developer** sees it read-only.
8. Verify browser DevTools Network tab shows **zero `localhost` / `127.0.0.1` calls** and **zero critical console errors**.
9. Confirm no `.env` files or secrets exist in GitHub.
