-- ============================================================
-- DevBrief Unified Database Schema (MySQL 8.0, InnoDB, utf8mb4)
-- Single shared database for Auth, Projects, Screens 1–3,
-- Demo Approvals, and Project Revisions.
-- ============================================================

CREATE DATABASE IF NOT EXISTS devbrief_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE devbrief_db;

-- 1. users
CREATE TABLE IF NOT EXISTS users (
  id BIGINT NOT NULL AUTO_INCREMENT,
  name VARCHAR(150) NOT NULL,
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(20) NOT NULL DEFAULT 'client',
  reset_token_hash VARCHAR(64) NULL,
  reset_token_expires_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role),
  KEY idx_users_reset_token (reset_token_hash),
  CONSTRAINT chk_users_role CHECK (role IN ('client', 'developer'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. projects
CREATE TABLE IF NOT EXISTS projects (
  id BIGINT NOT NULL AUTO_INCREMENT,
  owner_id BIGINT NOT NULL,
  title VARCHAR(200) NOT NULL,
  category VARCHAR(120) NOT NULL DEFAULT 'Website',
  original_description LONGTEXT NOT NULL,
  status VARCHAR(40) NOT NULL DEFAULT 'draft',
  current_brief_version INT NOT NULL DEFAULT 0,
  requirements_confirmed TINYINT(1) NOT NULL DEFAULT 0,
  demo_status VARCHAR(30) NOT NULL DEFAULT 'pending',
  is_approved TINYINT(1) NOT NULL DEFAULT 0,
  last_analysis_intent VARCHAR(500) NULL,
  last_analysis_summary LONGTEXT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_projects_owner_id (owner_id),
  KEY idx_projects_status (status),
  KEY idx_projects_category (category),
  CONSTRAINT fk_projects_owner
    FOREIGN KEY (owner_id) REFERENCES users (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. requirements
CREATE TABLE IF NOT EXISTS requirements (
  id BIGINT NOT NULL AUTO_INCREMENT,
  project_id BIGINT NOT NULL,
  description LONGTEXT NOT NULL,
  requirement_type VARCHAR(60) NOT NULL DEFAULT 'Functional',
  status VARCHAR(20) NOT NULL DEFAULT 'unclear',
  source VARCHAR(20) NOT NULL DEFAULT 'client',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_requirements_project_id (project_id),
  KEY idx_requirements_status (status),
  KEY idx_requirements_source (source),
  CONSTRAINT fk_requirements_project
    FOREIGN KEY (project_id) REFERENCES projects (id)
    ON DELETE CASCADE,
  CONSTRAINT chk_requirements_status
    CHECK (status IN ('confirmed', 'missing', 'unclear', 'conflicting')),
  CONSTRAINT chk_requirements_source
    CHECK (source IN ('client', 'ai'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. clarification_questions
CREATE TABLE IF NOT EXISTS clarification_questions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  project_id BIGINT NOT NULL,
  question_text LONGTEXT NOT NULL,
  question_key VARCHAR(120) NULL,
  related_requirement_id BIGINT NULL,
  category VARCHAR(40) NOT NULL DEFAULT 'missing',
  is_required TINYINT(1) NOT NULL DEFAULT 1,
  status VARCHAR(20) NOT NULL DEFAULT 'open',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_questions_project_id (project_id),
  KEY idx_questions_status (status),
  KEY idx_questions_related_req (related_requirement_id),
  CONSTRAINT fk_questions_project
    FOREIGN KEY (project_id) REFERENCES projects (id)
    ON DELETE CASCADE,
  CONSTRAINT fk_questions_requirement
    FOREIGN KEY (related_requirement_id) REFERENCES requirements (id)
    ON DELETE SET NULL,
  CONSTRAINT chk_questions_status
    CHECK (status IN ('open', 'answered'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. client_answers
CREATE TABLE IF NOT EXISTS client_answers (
  id BIGINT NOT NULL AUTO_INCREMENT,
  project_id BIGINT NOT NULL,
  question_id BIGINT NOT NULL,
  answer_text LONGTEXT NOT NULL,
  is_confirmed TINYINT(1) NOT NULL DEFAULT 1,
  answered_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_answers_question (question_id),
  KEY idx_answers_project_id (project_id),
  CONSTRAINT fk_answers_project
    FOREIGN KEY (project_id) REFERENCES projects (id)
    ON DELETE CASCADE,
  CONSTRAINT fk_answers_question
    FOREIGN KEY (question_id) REFERENCES clarification_questions (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. feature_recommendations
CREATE TABLE IF NOT EXISTS feature_recommendations (
  id BIGINT NOT NULL AUTO_INCREMENT,
  project_id BIGINT NOT NULL,
  name VARCHAR(200) NOT NULL,
  description LONGTEXT NOT NULL,
  reason LONGTEXT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'medium',
  source VARCHAR(20) NOT NULL DEFAULT 'ai',
  selection VARCHAR(20) NOT NULL DEFAULT 'pending',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_features_project_id (project_id),
  KEY idx_features_selection (selection),
  CONSTRAINT fk_features_project
    FOREIGN KEY (project_id) REFERENCES projects (id)
    ON DELETE CASCADE,
  CONSTRAINT chk_features_source
    CHECK (source IN ('ai', 'client')),
  CONSTRAINT chk_features_selection
    CHECK (selection IN ('yes', 'no', 'pending'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. project_briefs (versioned)
CREATE TABLE IF NOT EXISTS project_briefs (
  id BIGINT NOT NULL AUTO_INCREMENT,
  project_id BIGINT NOT NULL,
  version_number INT NOT NULL,
  title VARCHAR(200) NOT NULL,
  overview LONGTEXT NOT NULL,
  problem_statement LONGTEXT NOT NULL,
  objectives JSON NOT NULL,
  functional_requirements JSON NOT NULL,
  non_functional_requirements JSON NOT NULL,
  user_roles JSON NOT NULL,
  website_pages JSON NOT NULL,
  ui_ux_requirements JSON NOT NULL,
  technical_requirements JSON NOT NULL,
  scope JSON NOT NULL,
  is_finalized TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_briefs_project_version (project_id, version_number),
  KEY idx_briefs_project_id (project_id),
  CONSTRAINT fk_briefs_project
    FOREIGN KEY (project_id) REFERENCES projects (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. demo_approvals
CREATE TABLE IF NOT EXISTS demo_approvals (
  id BIGINT NOT NULL AUTO_INCREMENT,
  project_id BIGINT NOT NULL,
  brief_version INT NOT NULL DEFAULT 1,
  demo_status VARCHAR(30) NOT NULL,
  client_feedback LONGTEXT NULL,
  decided_by VARCHAR(150) NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_approvals_project_id (project_id),
  CONSTRAINT fk_approvals_project
    FOREIGN KEY (project_id) REFERENCES projects (id)
    ON DELETE CASCADE,
  CONSTRAINT chk_approvals_status
    CHECK (demo_status IN ('pending', 'approved', 'changes_requested'))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. project_revisions
CREATE TABLE IF NOT EXISTS project_revisions (
  id BIGINT NOT NULL AUTO_INCREMENT,
  project_id BIGINT NOT NULL,
  revision_number INT NOT NULL,
  description LONGTEXT NOT NULL,
  changed_by VARCHAR(150) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_revisions_project_number (project_id, revision_number),
  KEY idx_revisions_project_id (project_id),
  CONSTRAINT fk_revisions_project
    FOREIGN KEY (project_id) REFERENCES projects (id)
    ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
