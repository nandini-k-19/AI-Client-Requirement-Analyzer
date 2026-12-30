# DevBrief API Documentation

Interactive **Swagger UI** is available at `http://127.0.0.1:8000/docs` when the FastAPI backend is running.

## Base URL & Authentication
- Base URL (local): `http://127.0.0.1:8000`
- Auth scheme: `Authorization: Bearer <JWT_ACCESS_TOKEN>`
- All errors use a consistent envelope:
```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Human-readable error summary",
    "details": {}
  }
}
```

## System
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Reports service status, DB dialect/connectivity, and whether Gemini AI is configured. |

## Authentication (`/auth`)
| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/auth/register` | Public | Register a `client` or `developer` account (`201`, returns JWT + user). |
| `POST` | `/auth/login` | Public | Authenticate with email/password (`200`, returns JWT + user). |
| `GET` | `/auth/profile` | Bearer | Return current authenticated user (`200`). |
| `POST` | `/auth/forgot-password` | Public | Create a SHA-256 hashed, time-limited reset token (anti-enumeration response). |
| `POST` | `/auth/reset-password` | Public | Reset password using a valid single-use reset token. |

## Projects (`/projects`)
| Method | Endpoint | Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/projects` | Client | Create project with immutable `original_description` (`201`). |
| `GET` | `/projects` | Both | Clients list their own projects; developers list approved projects only. |
| `GET` | `/projects/{project_id}` | Owner / Dev (approved) | Project details, summary counts, and revision history. |
| `PUT` | `/projects/{project_id}` | Client Owner | Update `title` and/or `category` only (`original_description` is forbidden). |
| `DELETE` | `/projects/{project_id}` | Client Owner | Delete project and cascaded records (`204`). |

## Screen 1 — Requirements & AI Analysis (`/projects/{project_id}`)
| Method | Endpoint | Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/requirements` | Client Owner | Add a client requirement (`confirmed`, `missing`, `unclear`, or `conflicting`). |
| `PUT` | `/requirements/{requirement_id}` | Client Owner | Edit requirement description, type, or status (resets approval if approved). |
| `DELETE` | `/requirements/{requirement_id}` | Client Owner | Delete an individual requirement (`204`, resets approval if approved). |
| `POST` | `/analyze` | Client Owner | Call Gemini AI to classify gaps, generate non-repeating clarification questions, and suggest features. |
| `GET` | `/analysis` | Owner / Dev (approved) | Fetch requirements grouped into `confirmed`, `missing`, `unclear`, `conflicting`. |
| `GET` | `/questions` | Owner / Dev (approved) | List all clarification questions paired with saved answers. |
| `POST` | `/answers` | Client Owner | Save client answers, add confirmed requirements, and reset approval if previously approved. |
| `POST` | `/confirm` | Client Owner | Explicitly confirm Screen 1 requirements. |

## Screen 2 — Feature Recommendations (`/projects/{project_id}`)
| Method | Endpoint | Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/features` | Owner / Dev (approved) | List AI-suggested and client-added features. |
| `POST` | `/features` | Client Owner | Add a custom feature (auto-selected `yes`; resets approval if approved). |
| `PUT` | `/features/{feature_id}` | Client Owner | Update `selection` (`yes`/`no`/`pending`), `name`, `description`, or `priority`. |
| `DELETE` | `/features/{feature_id}` | Client Owner | Remove a feature (`204`, resets approval if approved). |
| `POST` | `/features/recommend` | Client Owner | Request additional Gemini feature suggestions with optional `focus` (skips duplicates; preserves existing Yes/No choices). |

## Screen 3 — Project Brief, PDF & Demo Approval (`/projects/{project_id}`)
| Method | Endpoint | Role | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/brief/generate` | Client Owner | Generate a new versioned 11-section brief via Gemini AI (requires Screen 1 confirmation). |
| `GET` | `/brief` | Owner / Dev (approved) | Fetch latest brief version. |
| `PUT` | `/brief` | Client Owner | Save manual brief edits as a new version (resets approval). |
| `GET` | `/brief/pdf` | Owner / Dev (approved) | Download formatted PDF brief (`application/pdf`). |
| `GET` | `/demo` | Owner / Dev (approved) | Retrieve safe structured JSON Demo Preview and approval history. |
| `POST` | `/demo/approval` | Client Owner | Explicitly approve latest brief & demo (unlocks read-only developer access). |
| `POST` | `/demo/request-changes` | Client Owner | Record change feedback, log revision, and reset approval. |

## Cross-Screen Sync & AI Chat (`/projects/{project_id}`)
| Method | Endpoint | Role | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/sync-status` | Owner / Dev (approved) | Compute `features_affected`, `brief_outdated`, `demo_outdated`, `approval_was_reset`, `outdated_sections`, and `recent_changes`. |
| `POST` | `/chat` | Client Owner | Send a screen-aware message + history to Gemini; returns `reply` and explicit `proposed_actions` (never auto-mutates DB). |
| `POST` | `/sync-update` | Client Owner | Regenerate a new versioned brief & demo from latest confirmed requirements and accepted features (preserves prior versions, resets approval). |

### Example `POST /projects/{project_id}/chat` Response
```json
{
  "reply": "I suggest adding online payment tracking as an unclear requirement pending client confirmation.",
  "proposed_actions": [
    {
      "action_type": "add_requirement",
      "label": "Add unclear requirement: Online payment tracking",
      "target_id": null,
      "payload": {
        "description": "Confirm whether online payment tracking is required.",
        "requirement_type": "Functional",
        "status": "unclear"
      }
    }
  ]
}
```

### AI Error Codes
| Status | Code | Meaning |
| :--- | :--- | :--- |
| `502` | `AI_INVALID_RESPONSE` | Gemini returned invalid JSON or failed Pydantic schema validation after retry. |
| `503` | `AI_NOT_CONFIGURED` / `AI_UNAVAILABLE` | `GEMINI_API_KEY` is missing or upstream API is unreachable / returned an error. |
| `504` | `AI_TIMEOUT` | Gemini request exceeded `AI_TIMEOUT_SECONDS`. |
