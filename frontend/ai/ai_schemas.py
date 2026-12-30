"""
Pydantic schemas (request & response models) for the DevBrief AI module.

Keeping all data validation and JSON response contracts in one file makes
integration with the main DevBrief backend straightforward and predictable.
"""

from __future__ import annotations

from typing import List, Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, field_validator


# ---------------------------------------------------------------------------
# Shared helper validators
# ---------------------------------------------------------------------------

def _validate_non_empty_text(value: str, field_name: str = "Text") -> str:
    """Strip whitespace and reject empty or blank strings."""
    cleaned = value.strip()
    if not cleaned:
        raise ValueError(f"{field_name} cannot be empty or whitespace only.")
    return cleaned


# ---------------------------------------------------------------------------
# Core reusable models
# ---------------------------------------------------------------------------

RequirementCategory = Literal["missing", "ambiguous", "conflicting"]
PriorityLevel = Literal["high", "medium", "low"]
SuggestionStatus = Literal["pending", "accepted", "rejected"]


class FeatureSuggestion(BaseModel):
    """A single AI-recommended feature that the client can accept or reject."""

    name: str = Field(..., description="Short, clear name of the recommended feature.")
    description: str = Field(..., description="Brief explanation of what the feature does.")
    reason: str = Field(..., description="Why this feature fits the client's project.")
    priority: PriorityLevel = Field(
        default="medium",
        description="Suggested priority level: high, medium, or low.",
    )
    status: SuggestionStatus = Field(
        default="pending",
        description="Client decision state. Only 'accepted' features become confirmed requirements.",
    )


class ClarificationQuestion(BaseModel):
    """A structured clarification question tied to a specific requirement gap."""

    id: str = Field(..., description="Short identifier such as Q1, Q2.")
    question: str = Field(..., description="Clear, client-friendly question.")
    category: RequirementCategory = Field(
        ...,
        description="Gap type that triggered this question: missing, ambiguous, or conflicting.",
    )
    related_requirement: str = Field(
        ...,
        description="The missing, ambiguous, or conflicting requirement this question resolves.",
    )
    suggested_options: List[str] = Field(
        default_factory=list,
        description="Optional short example answers to make replying easier for the client.",
    )


class ClientAnswer(BaseModel):
    """A client's answer to a previously asked clarification question."""

    question: str = Field(..., description="The clarification question that was asked.")
    answer: str = Field(..., description="The client's response to that question.")

    @field_validator("question")
    @classmethod
    def check_question(cls, value: str) -> str:
        return _validate_non_empty_text(value, "question")

    @field_validator("answer")
    @classmethod
    def check_answer(cls, value: str) -> str:
        return _validate_non_empty_text(value, "answer")


class FeatureDecision(BaseModel):
    """A client's accept/reject choice for an AI-suggested feature."""

    feature_name: str = Field(..., description="Name of the recommended feature.")
    accepted: bool = Field(
        ...,
        description="True if the client accepted the feature; False if rejected.",
    )

    @field_validator("feature_name")
    @classmethod
    def check_feature_name(cls, value: str) -> str:
        return _validate_non_empty_text(value, "feature_name")


# ---------------------------------------------------------------------------
# Internal Gemini output schemas
# (Used as response_schema so Gemini only produces semantic fields and cannot
#  accidentally mark unapproved feature suggestions as 'accepted'.)
# ---------------------------------------------------------------------------

class _RawFeatureSuggestion(BaseModel):
    """Schema requested directly from Gemini for feature recommendations."""

    name: str = Field(description="Short, clear name of the recommended feature.")
    description: str = Field(description="Brief explanation of what the feature does.")
    reason: str = Field(description="Why this feature is relevant to the project.")
    priority: PriorityLevel = Field(description="Suggested priority: high, medium, or low.")


class _RawClarificationQuestion(BaseModel):
    """Schema requested directly from Gemini for clarification questions."""

    question: str = Field(description="Specific, easy-to-answer question for the client.")
    category: RequirementCategory = Field(
        description="Gap category: missing, ambiguous, or conflicting."
    )
    related_requirement: str = Field(
        description="The requirement gap this question addresses."
    )
    suggested_options: List[str] = Field(
        description="2 to 4 concise example choices (empty list if open-ended)."
    )


class RawRequirementAnalysis(BaseModel):
    """Internal schema returned by Gemini for /ai/analyze and /ai/reanalyze."""

    project_type: str = Field(description="Type of project (e.g., Restaurant Website, E-Commerce Platform).")
    project_summary: str = Field(description="Concise 1-3 sentence summary of the client's project goal.")
    confirmed_requirements: List[str] = Field(
        description="ONLY requirements explicitly stated by the client or explicitly accepted."
    )
    functional_requirements: List[str] = Field(
        description="Specific actions or capabilities the system must perform based on explicit input."
    )
    non_functional_requirements: List[str] = Field(
        description="Explicit quality attributes like performance, security, mobile responsiveness, SEO."
    )
    user_roles: List[str] = Field(
        description="User types explicitly mentioned or clearly required by stated workflows (e.g., Customer, Admin)."
    )
    expected_features: List[str] = Field(
        description="Features explicitly requested by the client or explicitly accepted by the client."
    )
    missing_requirements: List[str] = Field(
        description="Important project details not provided by the client yet."
    )
    ambiguous_requirements: List[str] = Field(
        description="Client statements that are vague, subjective, or open to interpretation."
    )
    conflicting_requirements: List[str] = Field(
        description="Instructions from the client that contradict each other."
    )
    clarification_questions: List[str] = Field(
        description="Clear, project-specific questions addressing missing, ambiguous, and conflicting items."
    )
    feature_suggestions: List[_RawFeatureSuggestion] = Field(
        description="Relevant AI-recommended features that are NOT confirmed until the client accepts them."
    )


class RawQuestionGeneration(BaseModel):
    """Internal schema returned by Gemini for /ai/questions."""

    project_type: str = Field(description="Detected or provided project type.")
    questions: List[_RawClarificationQuestion] = Field(
        description="Targeted clarification questions that do not repeat already-answered questions."
    )


class RawFeatureRecommendations(BaseModel):
    """Internal schema returned by Gemini for /ai/suggestions."""

    project_type: str = Field(description="Detected or provided project type.")
    feature_suggestions: List[_RawFeatureSuggestion] = Field(
        description="Relevant, non-redundant feature recommendations tailored to the project."
    )


# ---------------------------------------------------------------------------
# Public API Request Models
# ---------------------------------------------------------------------------

class AnalyzeRequest(BaseModel):
    """Input payload for POST /ai/analyze."""

    client_message: str = Field(
        ...,
        min_length=1,
        max_length=15000,
        description="Unstructured project description sent by the client.",
    )

    @field_validator("client_message")
    @classmethod
    def check_client_message(cls, value: str) -> str:
        return _validate_non_empty_text(value, "client_message")


class QuestionsRequest(BaseModel):
    """Input payload for POST /ai/questions."""

    client_message: str = Field(
        ...,
        min_length=1,
        max_length=15000,
        description="Original unstructured client project message.",
    )
    previous_answers: List[ClientAnswer] = Field(
        default_factory=list,
        description="Clarification questions and answers already collected from the client.",
    )
    missing_requirements: List[str] = Field(
        default_factory=list,
        description="Optional list of known missing requirements from an earlier analysis.",
    )
    ambiguous_requirements: List[str] = Field(
        default_factory=list,
        description="Optional list of known ambiguous requirements from an earlier analysis.",
    )
    conflicting_requirements: List[str] = Field(
        default_factory=list,
        description="Optional list of known conflicting requirements from an earlier analysis.",
    )
    max_questions: int = Field(
        default=6,
        ge=1,
        le=15,
        description="Maximum number of clarification questions to generate.",
    )

    @field_validator("client_message")
    @classmethod
    def check_client_message(cls, value: str) -> str:
        return _validate_non_empty_text(value, "client_message")


class SuggestionsRequest(BaseModel):
    """Input payload for POST /ai/suggestions."""

    client_message: str = Field(
        ...,
        min_length=1,
        max_length=15000,
        description="Client project description.",
    )
    project_type: Optional[str] = Field(
        default=None,
        description="Optional known project type (e.g., Restaurant Website).",
    )
    confirmed_requirements: List[str] = Field(
        default_factory=list,
        description="Optional already-confirmed requirements to avoid redundant suggestions.",
    )
    rejected_features: List[str] = Field(
        default_factory=list,
        description="Optional features the client already rejected so they are not re-suggested.",
    )
    max_suggestions: int = Field(
        default=6,
        ge=1,
        le=15,
        description="Maximum number of feature suggestions to return.",
    )

    @field_validator("client_message")
    @classmethod
    def check_client_message(cls, value: str) -> str:
        return _validate_non_empty_text(value, "client_message")


class ReanalyzeRequest(BaseModel):
    """Input payload for POST /ai/reanalyze."""

    client_message: str = Field(
        ...,
        min_length=1,
        max_length=15000,
        description="Original unstructured client project description.",
    )
    answers: List[ClientAnswer] = Field(
        default_factory=list,
        description="New and/or cumulative answers provided by the client.",
    )
    feature_decisions: List[FeatureDecision] = Field(
        default_factory=list,
        description="Client accept/reject decisions on previously suggested features.",
    )
    previous_analysis: Optional[RequirementAnalysisResponse] = Field(
        default=None,
        description="Optional previous analysis output to refine incrementally.",
    )

    @field_validator("client_message")
    @classmethod
    def check_client_message(cls, value: str) -> str:
        return _validate_non_empty_text(value, "client_message")


# ---------------------------------------------------------------------------
# Public API Response Models
# ---------------------------------------------------------------------------

class RequirementAnalysisResponse(BaseModel):
    """
    Validated structured requirement analysis returned by POST /ai/analyze
    and POST /ai/reanalyze.
    """

    model_config = ConfigDict(extra="ignore")

    project_type: str = Field(default="Unspecified Software Project")
    project_summary: str = Field(default="")
    confirmed_requirements: List[str] = Field(default_factory=list)
    missing_requirements: List[str] = Field(default_factory=list)
    ambiguous_requirements: List[str] = Field(default_factory=list)
    conflicting_requirements: List[str] = Field(default_factory=list)
    clarification_questions: List[str] = Field(default_factory=list)
    feature_suggestions: List[FeatureSuggestion] = Field(default_factory=list)
    # Additional structured details extracted from the client message
    functional_requirements: List[str] = Field(default_factory=list)
    non_functional_requirements: List[str] = Field(default_factory=list)
    user_roles: List[str] = Field(default_factory=list)
    expected_features: List[str] = Field(default_factory=list)


class QuestionsResponse(BaseModel):
    """Response model for POST /ai/questions."""

    project_type: str = Field(default="Unspecified Software Project")
    clarification_questions: List[str] = Field(
        default_factory=list,
        description="Flat list of generated questions for simple integrations.",
    )
    detailed_questions: List[ClarificationQuestion] = Field(
        default_factory=list,
        description="Questions with gap category, target requirement, and suggested options.",
    )


class SuggestionsResponse(BaseModel):
    """Response model for POST /ai/suggestions."""

    project_type: str = Field(default="Unspecified Software Project")
    feature_suggestions: List[FeatureSuggestion] = Field(
        default_factory=list,
        description="Recommended features, all initialized with status='pending'.",
    )


# Resolve forward reference for ReanalyzeRequest.previous_analysis
ReanalyzeRequest.model_rebuild()
