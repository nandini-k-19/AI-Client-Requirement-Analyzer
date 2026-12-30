"""
FastAPI routes for the DevBrief AI & NLP module.

Two ways to use this file:
1. Integrate into the main DevBrief backend:
       from ai_routes import router as ai_router
       app.include_router(ai_router)

2. Run standalone for testing and development:
       uvicorn ai_routes:app --reload
   Then open http://127.0.0.1:8000/docs for interactive Swagger documentation.
"""

from __future__ import annotations

from fastapi import APIRouter, FastAPI, HTTPException, status

from ai_feature_recommender import recommend_features
from ai_question_generator import generate_clarification_questions
from ai_requirement_analyzer import (
    AIConfigurationError,
    AIModuleError,
    AIResponseParseError,
    AIServiceError,
    AIValidationError,
    analyze_requirements,
    reanalyze_requirements,
)
from ai_schemas import (
    AnalyzeRequest,
    QuestionsRequest,
    QuestionsResponse,
    ReanalyzeRequest,
    RequirementAnalysisResponse,
    SuggestionsRequest,
    SuggestionsResponse,
)

router = APIRouter(prefix="/ai", tags=["DevBrief AI"])


def _handle_ai_error(exc: AIModuleError) -> HTTPException:
    """Translate internal AI module exceptions into clean HTTP errors."""
    if isinstance(exc, AIValidationError):
        return HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )
    if isinstance(exc, AIConfigurationError):
        return HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )
    if isinstance(exc, (AIServiceError, AIResponseParseError)):
        return HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        )
    return HTTPException(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        detail="An unexpected error occurred in the AI module.",
    )


@router.post(
    "/analyze",
    response_model=RequirementAnalysisResponse,
    summary="Analyze a client project message",
)
def analyze_project(payload: AnalyzeRequest) -> RequirementAnalysisResponse:
    """
    Accept an unstructured client project message and return structured
    requirements, gap classifications, clarification questions, and
    pending feature suggestions.
    """
    try:
        return analyze_requirements(payload.client_message)
    except AIModuleError as exc:
        raise _handle_ai_error(exc) from exc


@router.post(
    "/questions",
    response_model=QuestionsResponse,
    summary="Generate dynamic clarification questions",
)
def create_questions(payload: QuestionsRequest) -> QuestionsResponse:
    """
    Generate project-specific clarification questions based on missing,
    ambiguous, and conflicting requirements while skipping answered topics.
    """
    try:
        return generate_clarification_questions(
            client_message=payload.client_message,
            previous_answers=payload.previous_answers,
            missing_requirements=payload.missing_requirements,
            ambiguous_requirements=payload.ambiguous_requirements,
            conflicting_requirements=payload.conflicting_requirements,
            max_questions=payload.max_questions,
        )
    except AIModuleError as exc:
        raise _handle_ai_error(exc) from exc


@router.post(
    "/suggestions",
    response_model=SuggestionsResponse,
    summary="Generate AI feature recommendations",
)
def create_suggestions(payload: SuggestionsRequest) -> SuggestionsResponse:
    """
    Recommend relevant features for the client's project. All returned
    suggestions have `status='pending'` until explicitly accepted by the client.
    """
    try:
        return recommend_features(
            client_message=payload.client_message,
            project_type=payload.project_type,
            confirmed_requirements=payload.confirmed_requirements,
            rejected_features=payload.rejected_features,
            max_suggestions=payload.max_suggestions,
        )
    except AIModuleError as exc:
        raise _handle_ai_error(exc) from exc


@router.post(
    "/reanalyze",
    response_model=RequirementAnalysisResponse,
    summary="Reanalyze requirements after client answers",
)
def reanalyze_project(payload: ReanalyzeRequest) -> RequirementAnalysisResponse:
    """
    Update the structured requirement analysis using new client answers and
    accept/reject decisions on suggested features. Only accepted features
    are promoted into `confirmed_requirements`.
    """
    try:
        return reanalyze_requirements(
            client_message=payload.client_message,
            answers=payload.answers,
            feature_decisions=payload.feature_decisions,
            previous_analysis=payload.previous_analysis,
        )
    except AIModuleError as exc:
        raise _handle_ai_error(exc) from exc


# Standalone FastAPI app for local testing and Swagger docs (/docs)
app = FastAPI(
    title="DevBrief AI Module",
    description=(
        "AI Integration & NLP module for DevBrief using the official Google "
        "Gemini Python SDK, Pydantic structured outputs, and FastAPI."
    ),
    version="1.0.0",
)
app.include_router(router)
