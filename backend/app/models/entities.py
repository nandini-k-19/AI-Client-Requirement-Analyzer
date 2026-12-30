"""Unified SQLAlchemy ORM models for all 9 DevBrief tables (MySQL 8.0 & SQLite test compatible)."""

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import (
    JSON,
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.mysql import LONGTEXT
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.session import Base

PK_ID = BigInteger().with_variant(Integer, "sqlite")
LONG_TEXT = Text().with_variant(LONGTEXT, "mysql")


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"
    __table_args__ = (
        CheckConstraint("role IN ('client', 'developer')", name="chk_users_role"),
        Index("idx_users_role", "role"),
        Index("idx_users_reset_token", "reset_token_hash"),
    )

    id: Mapped[int] = mapped_column(PK_ID, primary_key=True, autoincrement=True)
    name: Mapped[str] = mapped_column(String(150), nullable=False)
    email: Mapped[str] = mapped_column(String(255), nullable=False, unique=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(20), nullable=False, default="developer")
    reset_token_hash: Mapped[str | None] = mapped_column(String(64), nullable=True)
    reset_token_expires_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )

    projects: Mapped[list["Project"]] = relationship(
        back_populates="owner", cascade="all, delete-orphan"
    )


class Project(Base):
    __tablename__ = "projects"
    __table_args__ = (
        Index("idx_projects_owner_id", "owner_id"),
        Index("idx_projects_status", "status"),
        Index("idx_projects_category", "category"),
    )

    id: Mapped[int] = mapped_column(PK_ID, primary_key=True, autoincrement=True)
    owner_id: Mapped[int] = mapped_column(
        PK_ID, ForeignKey("users.id", ondelete="CASCADE"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(120), nullable=False, default="Website")
    original_description: Mapped[str] = mapped_column(LONG_TEXT, nullable=False)
    status: Mapped[str] = mapped_column(String(40), nullable=False, default="draft")
    current_brief_version: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    requirements_confirmed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    demo_status: Mapped[str] = mapped_column(String(30), nullable=False, default="pending")
    is_approved: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    last_analysis_intent: Mapped[str | None] = mapped_column(String(500), nullable=True)
    last_analysis_summary: Mapped[str | None] = mapped_column(LONG_TEXT, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    owner: Mapped["User"] = relationship(back_populates="projects")
    requirements: Mapped[list["Requirement"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )
    questions: Mapped[list["ClarificationQuestion"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )
    answers: Mapped[list["ClientAnswer"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )
    features: Mapped[list["FeatureRecommendation"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )
    briefs: Mapped[list["ProjectBrief"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )
    approvals: Mapped[list["DemoApproval"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )
    revisions: Mapped[list["ProjectRevision"]] = relationship(
        back_populates="project", cascade="all, delete-orphan"
    )


class Requirement(Base):
    __tablename__ = "requirements"
    __table_args__ = (
        CheckConstraint(
            "status IN ('confirmed', 'missing', 'unclear', 'conflicting')",
            name="chk_requirements_status",
        ),
        CheckConstraint("source IN ('client', 'ai')", name="chk_requirements_source"),
        Index("idx_requirements_project_id", "project_id"),
        Index("idx_requirements_status", "status"),
        Index("idx_requirements_source", "source"),
    )

    id: Mapped[int] = mapped_column(PK_ID, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(
        PK_ID, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    description: Mapped[str] = mapped_column(LONG_TEXT, nullable=False)
    requirement_type: Mapped[str] = mapped_column(
        String(60), nullable=False, default="Functional"
    )
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="unclear")
    source: Mapped[str] = mapped_column(String(20), nullable=False, default="client")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    project: Mapped["Project"] = relationship(back_populates="requirements")


class ClarificationQuestion(Base):
    __tablename__ = "clarification_questions"
    __table_args__ = (
        CheckConstraint("status IN ('open', 'answered')", name="chk_questions_status"),
        Index("idx_questions_project_id", "project_id"),
        Index("idx_questions_status", "status"),
        Index("idx_questions_related_req", "related_requirement_id"),
    )

    id: Mapped[int] = mapped_column(PK_ID, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(
        PK_ID, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    question_text: Mapped[str] = mapped_column(LONG_TEXT, nullable=False)
    question_key: Mapped[str | None] = mapped_column(String(120), nullable=True)
    related_requirement_id: Mapped[int | None] = mapped_column(
        PK_ID, ForeignKey("requirements.id", ondelete="SET NULL"), nullable=True
    )
    category: Mapped[str] = mapped_column(String(40), nullable=False, default="missing")
    is_required: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    status: Mapped[str] = mapped_column(String(20), nullable=False, default="open")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )

    project: Mapped["Project"] = relationship(back_populates="questions")
    answer: Mapped["ClientAnswer | None"] = relationship(
        back_populates="question", uselist=False, cascade="all, delete-orphan"
    )


class ClientAnswer(Base):
    __tablename__ = "client_answers"
    __table_args__ = (
        UniqueConstraint("question_id", name="uq_answers_question"),
        Index("idx_answers_project_id", "project_id"),
    )

    id: Mapped[int] = mapped_column(PK_ID, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(
        PK_ID, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    question_id: Mapped[int] = mapped_column(
        PK_ID, ForeignKey("clarification_questions.id", ondelete="CASCADE"), nullable=False
    )
    answer_text: Mapped[str] = mapped_column(LONG_TEXT, nullable=False)
    is_confirmed: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    answered_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )

    project: Mapped["Project"] = relationship(back_populates="answers")
    question: Mapped["ClarificationQuestion"] = relationship(back_populates="answer")


class FeatureRecommendation(Base):
    __tablename__ = "feature_recommendations"
    __table_args__ = (
        CheckConstraint("source IN ('ai', 'client')", name="chk_features_source"),
        CheckConstraint(
            "selection IN ('yes', 'no', 'pending')", name="chk_features_selection"
        ),
        Index("idx_features_project_id", "project_id"),
        Index("idx_features_selection", "selection"),
    )

    id: Mapped[int] = mapped_column(PK_ID, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(
        PK_ID, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    name: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(LONG_TEXT, nullable=False)
    reason: Mapped[str | None] = mapped_column(LONG_TEXT, nullable=True)
    priority: Mapped[str] = mapped_column(String(20), nullable=False, default="medium")
    source: Mapped[str] = mapped_column(String(20), nullable=False, default="ai")
    selection: Mapped[str] = mapped_column(String(20), nullable=False, default="pending")
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    project: Mapped["Project"] = relationship(back_populates="features")


class ProjectBrief(Base):
    __tablename__ = "project_briefs"
    __table_args__ = (
        UniqueConstraint("project_id", "version_number", name="uq_briefs_project_version"),
        Index("idx_briefs_project_id", "project_id"),
    )

    id: Mapped[int] = mapped_column(PK_ID, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(
        PK_ID, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    version_number: Mapped[int] = mapped_column(Integer, nullable=False)
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    overview: Mapped[str] = mapped_column(LONG_TEXT, nullable=False)
    problem_statement: Mapped[str] = mapped_column(LONG_TEXT, nullable=False)
    objectives: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    functional_requirements: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    non_functional_requirements: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    user_roles: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    website_pages: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    ui_ux_requirements: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    technical_requirements: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    scope: Mapped[dict[str, Any]] = mapped_column(JSON, nullable=False, default=dict)
    is_finalized: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now, onupdate=utc_now
    )

    project: Mapped["Project"] = relationship(back_populates="briefs")


class DemoApproval(Base):
    __tablename__ = "demo_approvals"
    __table_args__ = (
        CheckConstraint(
            "demo_status IN ('pending', 'approved', 'changes_requested')",
            name="chk_approvals_status",
        ),
        Index("idx_approvals_project_id", "project_id"),
    )

    id: Mapped[int] = mapped_column(PK_ID, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(
        PK_ID, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    brief_version: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    demo_status: Mapped[str] = mapped_column(String(30), nullable=False)
    client_feedback: Mapped[str | None] = mapped_column(LONG_TEXT, nullable=True)
    decided_by: Mapped[str | None] = mapped_column(String(150), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )

    project: Mapped["Project"] = relationship(back_populates="approvals")


class ProjectRevision(Base):
    __tablename__ = "project_revisions"
    __table_args__ = (
        UniqueConstraint("project_id", "revision_number", name="uq_revisions_project_number"),
        Index("idx_revisions_project_id", "project_id"),
    )

    id: Mapped[int] = mapped_column(PK_ID, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(
        PK_ID, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    revision_number: Mapped[int] = mapped_column(Integer, nullable=False)
    description: Mapped[str] = mapped_column(LONG_TEXT, nullable=False)
    changed_by: Mapped[str] = mapped_column(String(150), nullable=False)
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )

    project: Mapped["Project"] = relationship(back_populates="revisions")


class ProjectImage(Base):
    """Per-project uploaded design reference images analyzed by Gemini Vision."""

    __tablename__ = "project_images"
    __table_args__ = (Index("idx_project_images_project_id", "project_id"),)

    id: Mapped[int] = mapped_column(PK_ID, primary_key=True, autoincrement=True)
    project_id: Mapped[int] = mapped_column(
        PK_ID, ForeignKey("projects.id", ondelete="CASCADE"), nullable=False
    )
    original_name: Mapped[str] = mapped_column(String(255), nullable=False)
    mime_type: Mapped[str] = mapped_column(String(80), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    stored_path: Mapped[str] = mapped_column(String(500), nullable=False)
    ai_description: Mapped[str | None] = mapped_column(LONG_TEXT, nullable=True)
    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, default=utc_now
    )
