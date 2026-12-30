# DevBrief Unified ER Diagram (9 Tables)

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : "owns (1:N)"
    PROJECTS ||--o{ REQUIREMENTS : "has (1:N)"
    PROJECTS ||--o{ CLARIFICATION_QUESTIONS : "has (1:N)"
    REQUIREMENTS ||--o{ CLARIFICATION_QUESTIONS : "links (1:N, optional)"
    CLARIFICATION_QUESTIONS ||--o| CLIENT_ANSWERS : "answered by (1:1)"
    PROJECTS ||--o{ FEATURE_RECOMMENDATIONS : "has (1:N)"
    PROJECTS ||--o{ PROJECT_BRIEFS : "versions (1:N)"
    PROJECTS ||--o{ DEMO_APPROVALS : "records (1:N)"
    PROJECTS ||--o{ PROJECT_REVISIONS : "tracks (1:N)"

    USERS {
        bigint id PK
        varchar name
        varchar email UK
        varchar password_hash
        varchar role "client | developer"
        datetime created_at
    }
    PROJECTS {
        bigint id PK
        bigint owner_id FK
        varchar title
        varchar category
        longtext original_description
        varchar status
        int current_brief_version
        tinyint requirements_confirmed
        varchar demo_status
        tinyint is_approved
        varchar last_analysis_intent
        longtext last_analysis_summary
        datetime created_at
        datetime updated_at
    }
    REQUIREMENTS {
        bigint id PK
        bigint project_id FK
        longtext description
        varchar requirement_type
        varchar status "confirmed | missing | unclear | conflicting"
        varchar source "client | ai"
        datetime created_at
        datetime updated_at
    }
    CLARIFICATION_QUESTIONS {
        bigint id PK
        bigint project_id FK
        longtext question_text
        varchar question_key
        bigint related_requirement_id FK
        varchar category
        tinyint is_required
        varchar status "open | answered"
        datetime created_at
    }
    CLIENT_ANSWERS {
        bigint id PK
        bigint project_id FK
        bigint question_id FK
        longtext answer_text
        tinyint is_confirmed
        datetime answered_at
    }
    FEATURE_RECOMMENDATIONS {
        bigint id PK
        bigint project_id FK
        varchar name
        longtext description
        longtext reason
        varchar priority
        varchar source "ai | client"
        varchar selection "yes | no | pending"
        datetime created_at
        datetime updated_at
    }
    PROJECT_BRIEFS {
        bigint id PK
        bigint project_id FK
        int version_number
        varchar title
        longtext overview
        longtext problem_statement
        json objectives
        json functional_requirements
        json non_functional_requirements
        json user_roles
        json website_pages
        json ui_ux_requirements
        json technical_requirements
        json scope
        tinyint is_finalized
        datetime created_at
        datetime updated_at
    }
    DEMO_APPROVALS {
        bigint id PK
        bigint project_id FK
        int brief_version
        varchar demo_status "pending | approved | changes_requested"
        longtext client_feedback
        varchar decided_by
        datetime created_at
    }
    PROJECT_REVISIONS {
        bigint id PK
        bigint project_id FK
        int revision_number
        longtext description
        varchar changed_by
        datetime created_at
    }
```
