# DevBrief Database Documentation

Single shared **MySQL 8.0** database: **`devbrief_db`** (`utf8mb4_unicode_ci`).

- DDL Schema: [`../database/schema.sql`](../database/schema.sql)
- Sample Seed Data: [`../database/seed.sql`](../database/seed.sql)
- ER Diagram: [`../database/ER_diagram.md`](../database/ER_diagram.md)
- SQLAlchemy ORM Models: [`../backend/app/models/entities.py`](../backend/app/models/entities.py)

## Tables (9)

1. **`users`** — Accounts (`client` / `developer`), unique email, bcrypt `password_hash`, and optional hashed reset token + expiry.
2. **`projects`** — Owner FK, immutable `original_description`, `category`, `status`, `current_brief_version`, `requirements_confirmed`, `demo_status`, `is_approved`, and AI `last_analysis_intent` / `last_analysis_summary`.
3. **`requirements`** — Project requirements grouped by `status` (`confirmed`, `missing`, `unclear`, `conflicting`) and `source` (`client`, `ai`).
4. **`clarification_questions`** — Dynamic AI questions keyed by `question_key` so answered questions are never duplicated or repeated.
5. **`client_answers`** — One confirmed answer per question (unique FK on `question_id`).
6. **`feature_recommendations`** — AI suggestions and client-added features with `priority` (`high`, `medium`, `low`), `source`, and `selection` (`yes`, `no`, `pending`).
7. **`project_briefs`** — Versioned 11-section JSON briefs (`UNIQUE(project_id, version_number)`). Older versions are preserved whenever a new brief is generated or edited.
8. **`demo_approvals`** — Full audit trail of `approved` and `changes_requested` decisions tied to `brief_version`.
9. **`project_revisions`** — Complete numbered change log per project (also drives cross-screen sync impact detection in `GET /projects/{id}/sync-status`).

## Setup (MySQL Workbench)

1. Open **MySQL Workbench** and connect to your local MySQL 8.0 server.
2. Run `database/schema.sql` to create `devbrief_db` and all 9 tables.
3. Optionally run `database/seed.sql` to load sample data.
4. Configure `DATABASE_URL` in `backend/.env`:
   ```env
   DATABASE_URL=mysql+pymysql://root:YOUR_MYSQL_PASSWORD@127.0.0.1:3306/devbrief_db?charset=utf8mb4
   ```
5. Start FastAPI and verify `GET http://127.0.0.1:8000/health` returns `"dialect": "mysql", "connected": true`.

## Cross-Screen Sync Without Schema Changes
No extra tables are required for cross-screen synchronization: `backend/app/routes/sync.py` derives `features_affected`, `brief_outdated`, `demo_outdated`, and `approval_was_reset` directly from `project_revisions`, `project_briefs`, `demo_approvals`, and `projects.is_approved`.
