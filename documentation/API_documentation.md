# DevBrief API Documentation

Interactive Swagger UI is available at **`http://127.0.0.1:8000/docs`** when FastAPI is running.

## Authentication (`/auth`)
- `POST /auth/register` — Register `client` or `developer` account (`201`, returns JWT + user).
- `POST /auth/login` — Authenticate with email/password (`200`, returns JWT + user).
- `GET /auth/profile` — Return current authenticated user (`200`, requires Bearer JWT).
- `POST /auth/forgot-password` — Issue SHA-256 hashed, time-limited reset token (anti-enumeration message).
- `POST /auth/reset-password` — Reset password using a valid single-use reset token.

## Projects (`/projects`)
- `POST /projects` — Client creates project (`201`).
- `GET /projects` — Clients see their own projects; developers see approved projects only.
- `GET /projects/{project_id}` — Project details, counts, and revision history.
- `PUT /projects/{project_id}` — Update title/category only (`original_description` is immutable).
- `DELETE /projects/{project_id}` — Owner deletes project (`204`).

## Screen 1 — Requirements & AI Analysis (`/projects/{project_id}`)
- `POST /requirements` — Add confirmed client requirement.
- `PUT /requirements/{requirement_id}` — Edit an individual requirement's description, type, or status.
- `DELETE /requirements/{requirement_id}` — Delete an individual requirement (`204`).
- `POST /analyze` — Call Google Gemini AI to classify Confirmed/Missing/Unclear/Conflicting, generate non-repeating clarification questions, and suggest features.
- `GET /analysis` — Fetch grouped analysis.
- `GET /questions` — List all clarification questions with answers.
- `POST /answers` — Save answers & record them as confirmed client requirements.
- `POST /confirm` — Explicitly confirm Screen 1 requirements.

## Screen 2 — Feature Recommendations (`/projects/{project_id}`)
- `GET /features` — List AI-suggested and client-added features.
- `POST /features` — Add a custom feature (auto-selected `yes`).
- `PUT /features/{feature_id}` — Set `yes` / `no` / `pending` or edit feature details.

## Screen 3 — Brief, PDF & Demo (`/projects/{project_id}`)
- `POST /brief/generate` — Generate versioned 11-section brief via Gemini AI (requires Screen 1 confirmation).
- `GET /brief` — Fetch latest brief version.
- `PUT /brief` — Save manual edits as a new version (resets approval).
- `GET /brief/pdf` — Download formatted PDF brief.
- `GET /demo` — Retrieve safe structured JSON Demo Preview.
- `POST /demo/approval` — Explicitly approve brief & demo (unlocks read-only developer access).
- `POST /demo/request-changes` — Record change feedback and reset approval.
