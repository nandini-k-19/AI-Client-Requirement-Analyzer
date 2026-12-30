# DevBrief Database Documentation

Single shared **MySQL 8.0** database: `devbrief_db` (`utf8mb4_unicode_ci`).
DDL scripts live in [`../database/schema.sql`](../database/schema.sql), seed data in [`../database/seed.sql`](../database/seed.sql), and ER diagram in [`../database/ER_diagram.md`](../database/ER_diagram.md).

## Tables (9)
1. **`users`** — Accounts (`client` / `developer`), unique email, bcrypt `password_hash`.
2. **`projects`** — Owner FK, immutable `original_description`, category, status, `current_brief_version`, `requirements_confirmed`, `demo_status`, `is_approved`, AI intent/summary.
3. **`requirements`** — Grouped by `status` (`confirmed`, `missing`, `unclear`, `conflicting`) and `source` (`client`, `ai`).
4. **`clarification_questions`** — Dynamic AI questions keyed by `question_key` so answered questions are never repeated.
5. **`client_answers`** — One confirmed answer per question (unique FK on `question_id`).
6. **`feature_recommendations`** — AI suggestions and client custom features with `selection` (`yes`, `no`, `pending`).
7. **`project_briefs`** — Versioned 11-section JSON briefs (`UNIQUE(project_id, version_number)`).
8. **`demo_approvals`** — Audit log of `approved` / `changes_requested` decisions with feedback.
9. **`project_revisions`** — Complete numbered change log per project.
