"""Unified Pydantic v2 schemas for DevBrief API."""

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator, model_validator

UserRole = Literal["developer"]
ReqStatus = Literal["confirmed", "missing", "unclear", "conflicting"]
ReqSource = Literal["client", "ai"]
FeatureSelection = Literal["yes", "no", "pending"]
DemoDecision = Literal["approved", "changes_requested"]


def _clean_text(value: str) -> str:
    cleaned = value.strip()
    if not cleaned:
        raise ValueError("Field cannot be blank or whitespace only.")
    return cleaned


def _clean_list(items: list[str]) -> list[str]:
    return [i.strip() for i in items if i and i.strip()]


# --- Auth (Developer-Only) ---
class RegisterRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(..., min_length=2, max_length=150)
    email: EmailStr
    password: str = Field(..., min_length=8, max_length=128)
    confirm_password: str | None = Field(default=None, min_length=8, max_length=128)

    @field_validator("name")
    @classmethod
    def check_name(cls, v: str) -> str:
        return _clean_text(v)

    @field_validator("email")
    @classmethod
    def lower_email(cls, v: EmailStr) -> str:
        return str(v).strip().lower()

    @model_validator(mode="after")
    def check_passwords_match(self) -> "RegisterRequest":
        if self.confirm_password is not None and self.password != self.confirm_password:
            raise ValueError("Passwords do not match.")
        return self


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr
    password: str = Field(..., min_length=1, max_length=128)

    @field_validator("email")
    @classmethod
    def lower_email(cls, v: EmailStr) -> str:
        return str(v).strip().lower()


class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    name: str
    email: str
    role: str
    created_at: datetime


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: UserOut


class ForgotPasswordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    email: EmailStr

    @field_validator("email")
    @classmethod
    def lower_email(cls, v: EmailStr) -> str:
        return str(v).strip().lower()


class ResetPasswordRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    token: str = Field(..., min_length=16, max_length=256)
    new_password: str = Field(..., min_length=8, max_length=128)


class MessageResponse(BaseModel):
    message: str


# --- Projects ---
class ProjectCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(..., min_length=2, max_length=200)
    category: str = Field(default="Restaurant Website", min_length=2, max_length=120)
    original_description: str = Field(..., min_length=10, max_length=20000)

    @field_validator("title", "category", "original_description")
    @classmethod
    def strip_req(cls, v: str) -> str:
        return _clean_text(v)


class ProjectUpdate(BaseModel):
    """Metadata update only — original_description stays immutable."""

    model_config = ConfigDict(extra="forbid")
    title: str | None = Field(default=None, min_length=2, max_length=200)
    category: str | None = Field(default=None, min_length=2, max_length=120)


class RevisionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    revision_number: int
    description: str
    changed_by: str
    created_at: datetime


class ProjectOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    owner_id: int
    title: str
    category: str
    original_description: str
    status: str
    current_brief_version: int
    requirements_confirmed: bool
    demo_status: str
    is_approved: bool
    last_analysis_intent: str | None
    last_analysis_summary: str | None
    created_at: datetime
    updated_at: datetime


class ProjectDetailOut(ProjectOut):
    owner_name: str | None = None
    revisions: list[RevisionOut] = Field(default_factory=list)
    counts: dict[str, int] = Field(default_factory=dict)


# --- Screen 1: Requirements, Analysis, Questions, Answers ---
class RequirementCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    description: str = Field(..., min_length=3, max_length=5000)
    requirement_type: str = Field(default="Functional", max_length=60)
    status: ReqStatus = "confirmed"

    @field_validator("description")
    @classmethod
    def strip_desc(cls, v: str) -> str:
        return _clean_text(v)


class RequirementUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    description: str | None = Field(default=None, min_length=3, max_length=5000)
    requirement_type: str | None = Field(default=None, min_length=2, max_length=60)
    status: ReqStatus | None = None

    @field_validator("description", "requirement_type")
    @classmethod
    def strip_opt(cls, v: str | None) -> str | None:
        return None if v is None else _clean_text(v)


class RequirementOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    project_id: int
    description: str
    requirement_type: str
    status: str
    source: str
    evidence_phrase: str | None = None
    clarification_needed: str | None = None
    created_at: datetime
    updated_at: datetime


class VagueTermOut(BaseModel):
    term: str
    original_phrase: str
    reason: str
    suggested_question: str
    classification: str = "unclear"


class ReanalysisDiffOut(BaseModel):
    newly_identified: list[str] = Field(default_factory=list)
    modified: list[str] = Field(default_factory=list)
    previously_confirmed: list[str] = Field(default_factory=list)
    newly_missing_or_unclear: list[str] = Field(default_factory=list)


class GapItemOut(BaseModel):
    area: str
    missing_information: str
    why_it_matters: str
    priority: str
    suggested_question: str


class QualityReportOut(BaseModel):
    total_requirements: int
    confirmed_count: int
    unclear_count: int
    missing_count: int
    vague_term_count: int
    evidence_coverage_pct: int
    unresolved_critical_questions: int
    needs_human_confirmation: int
    note: str


class AnalysisGroupedOut(BaseModel):
    project_id: int
    intent: str | None
    summary: str | None
    requirements_confirmed: bool
    confirmed: list[RequirementOut]
    missing: list[RequirementOut]
    unclear: list[RequirementOut]
    conflicting: list[RequirementOut]
    vague_terms: list[VagueTermOut] = Field(default_factory=list)
    gap_analysis: list[GapItemOut] = Field(default_factory=list)
    quality_report: QualityReportOut | None = None
    reanalysis_diff: ReanalysisDiffOut | None = None


class QuestionOut(BaseModel):
    id: int
    project_id: int
    question_text: str
    question_key: str | None
    category: str
    priority: str = "medium"
    is_required: bool
    status: str
    answer_text: str | None
    is_confirmed: bool | None
    answered_at: datetime | None
    created_at: datetime


class QuestionCreateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question_text: str = Field(..., min_length=5, max_length=1500)
    category: Literal["missing", "unclear", "conflicting"] = "missing"

    @field_validator("question_text")
    @classmethod
    def strip_new_q(cls, v: str) -> str:
        return _clean_text(v)


class QuestionUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question_text: str = Field(..., min_length=5, max_length=1500)

    @field_validator("question_text")
    @classmethod
    def strip_q(cls, v: str) -> str:
        return _clean_text(v)


class ReanalyzeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    updated_description: str = Field(..., min_length=10, max_length=20000)

    @field_validator("updated_description")
    @classmethod
    def strip_upd(cls, v: str) -> str:
        return _clean_text(v)


class AnswerItem(BaseModel):
    model_config = ConfigDict(extra="forbid")
    question_id: int = Field(..., gt=0)
    answer_text: str = Field(..., min_length=1, max_length=5000)

    @field_validator("answer_text")
    @classmethod
    def strip_ans(cls, v: str) -> str:
        return _clean_text(v)


class SubmitAnswersRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    answers: list[AnswerItem] = Field(..., min_length=1)


# --- Screen 2: Features ---
class FeatureCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    name: str = Field(..., min_length=2, max_length=200)
    description: str = Field(..., min_length=3, max_length=3000)
    reason: str | None = Field(default=None, max_length=1500)
    priority: Literal["high", "medium", "low"] = "medium"

    @field_validator("name", "description")
    @classmethod
    def strip_feat(cls, v: str) -> str:
        return _clean_text(v)


class FeatureUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")
    selection: FeatureSelection | None = None
    name: str | None = Field(default=None, min_length=2, max_length=200)
    description: str | None = Field(default=None, min_length=3, max_length=3000)
    priority: Literal["high", "medium", "low"] | None = None


class RecommendMoreFeaturesRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    focus: str = Field(default="", max_length=500)


class FeatureOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    project_id: int
    name: str
    description: str
    reason: str | None
    priority: str
    source: str
    selection: str
    created_at: datetime
    updated_at: datetime


# --- Screen 3: Brief ---
class BriefUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    title: str = Field(..., min_length=2, max_length=200)
    overview: str = Field(..., min_length=10, max_length=10000)
    problem_statement: str = Field(..., min_length=10, max_length=10000)
    objectives: list[str] = Field(default_factory=list)
    functional_requirements: list[str] = Field(default_factory=list)
    non_functional_requirements: list[str] = Field(default_factory=list)
    user_roles: list[str] = Field(default_factory=list)
    website_pages: list[str] = Field(default_factory=list)
    ui_ux_requirements: list[str] = Field(default_factory=list)
    technical_requirements: list[str] = Field(default_factory=list)
    scope: dict[str, Any] = Field(default_factory=dict)

    @field_validator("title", "overview", "problem_statement")
    @classmethod
    def strip_text(cls, v: str) -> str:
        return _clean_text(v)

    @field_validator(
        "objectives",
        "functional_requirements",
        "non_functional_requirements",
        "user_roles",
        "website_pages",
        "ui_ux_requirements",
        "technical_requirements",
    )
    @classmethod
    def clean_lists(cls, v: list[str]) -> list[str]:
        return _clean_list(v)


class BriefOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    project_id: int
    version_number: int
    title: str
    overview: str
    problem_statement: str
    objectives: list[str]
    functional_requirements: list[str]
    non_functional_requirements: list[str]
    user_roles: list[str]
    website_pages: list[str]
    ui_ux_requirements: list[str]
    technical_requirements: list[str]
    scope: dict[str, Any]
    is_finalized: bool
    created_at: datetime
    updated_at: datetime


# --- Demo & Approvals ---
class DemoApprovalRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    comment: str | None = Field(default=None, max_length=3000)


class DemoChangeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    feedback: str = Field(..., min_length=5, max_length=5000)

    @field_validator("feedback")
    @classmethod
    def strip_fb(cls, v: str) -> str:
        return _clean_text(v)


class ApprovalOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)
    id: int
    project_id: int
    brief_version: int
    demo_status: str
    client_feedback: str | None
    decided_by: str | None
    created_at: datetime


class DemoPreviewOut(BaseModel):
    project_id: int
    title: str
    category: str
    brief_version: int
    demo_status: str
    is_approved: bool
    tagline: str
    nav_items: list[str]
    hero_cta: str
    highlights: list[str]
    sections: list[dict[str, Any]]
    accepted_features: list[str]
    approvals: list[ApprovalOut]


# --- Cross-Screen Sync & AI Chat ---
class ChatHistoryItem(BaseModel):
    role: Literal["user", "assistant"]
    content: str = Field(..., min_length=1, max_length=6000)


class ProjectChatRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message: str = Field(..., min_length=1, max_length=4000)
    screen: Literal["screen1", "screen2", "screen3"] = "screen1"
    history: list[ChatHistoryItem] = Field(default_factory=list)


class ProposedActionOut(BaseModel):
    action_type: str
    label: str
    target_id: int | None = None
    payload: dict[str, Any] = Field(default_factory=dict)


class ProjectChatResponse(BaseModel):
    reply: str
    proposed_actions: list[ProposedActionOut] = Field(default_factory=list)


class BriefChatUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    message: str = Field(..., min_length=1, max_length=4000)
    history: list[ChatHistoryItem] = Field(default_factory=list)
    current_brief: dict[str, Any] | None = None


class BriefChatUpdateResponse(BaseModel):
    reply: str
    changed_sections: list[str] = Field(default_factory=list)
    brief: BriefOut


class SyncStatusOut(BaseModel):
    project_id: int
    features_affected: bool
    brief_outdated: bool
    demo_outdated: bool
    approval_was_reset: bool
    outdated_sections: list[str] = Field(default_factory=list)
    recent_changes: list[str] = Field(default_factory=list)
    latest_brief_version: int
    is_approved: bool
    demo_status: str
