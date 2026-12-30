# DevBrief Frontend

React 18 + Vite 6 + Tailwind CSS 3 frontend for **DevBrief**, connected live to the FastAPI + MySQL 8.0 + Google Gemini backend.

## Pages & Components
- **`src/pages/LandingPage.jsx`** — Product overview, three-screen workflow, and authentication links.
- **`src/pages/AuthPage.jsx`** — Login, Registration (Client / Developer roles), Forgot Password, and Reset Password.
- **`src/pages/UnifiedDashboard.jsx`** — Project creation and listing (clients manage their own projects; developers view approved briefs read-only).
- **`src/pages/ProjectWorkspace.jsx`** — Unified Three-Screen workspace:
  - **Screen 1:** Immutable original message, AI analysis groups, requirement edit/delete, dynamic clarification questions, explicit confirmation.
  - **Screen 2:** YES/NO feature cards, edit/delete, custom features, **Request More AI Suggestions**, and cross-screen **Impact Alert** banner.
  - **Screen 3:** Editable 11-section versioned brief, PDF download, interactive demo preview, approve/request changes, outdated section badges, approval reset notice, and **Update Documentation & Demo** button.
- **`src/components/ProjectAIChat.jsx`** — Slide-out AI assistant persisted per project in `localStorage` with explicit **Apply / Dismiss** buttons.
- **`src/components/InteractiveDemoPreview.jsx`** — Safe structured website demo preview (including interactive restaurant reservation test form).
- **`src/services/api.js`** — REST API client wired to `VITE_API_BASE_URL` (stores only the JWT token; never embeds AI or DB keys).

## Local Setup & Run

```powershell
cd frontend
npm install
Copy-Item .env.example .env
npm run dev -- --host 127.0.0.1 --port 5173
```

## Tests & Production Build

```powershell
cd frontend
npm test
npm run build
```

> **Note:** `frontend/ai/` is preserved from an earlier PR (`ai-module`) as a standalone reference module. The running web application uses `backend/app/ai/gemini_client.py` via FastAPI.
