"""
Main AI Requirement Analysis module for DevBrief.

This module handles:
1. Secure Gemini API client initialization via environment variables.
2. Safe, structured JSON generation with Pydantic validation and fallback parsing.
3. Initial requirement analysis (`analyze_requirements`).
4. Incremental reanalysis after client answers and feature decisions (`reanalyze_requirements`).

It also provides shared helpers reused by `ai_question_generator.py` and
`ai_feature_recommender.py`.
"""

from __future__ import annotations

import json
import logging
import os
import re
from typing import Dict, List, Optional, Type, TypeVar

from dotenv import load_dotenv
from google import genai
from pydantic import BaseModel, ValidationError

from ai_prompts import (
    REQUIREMENT_ANALYZER_SYSTEM_PROMPT,
    build_analysis_prompt,
    build_reanalysis_prompt,
)
from ai_schemas import (
    ClientAnswer,
    FeatureDecision,
    FeatureSuggestion,
    RawRequirementAnalysis,
    RequirementAnalysisResponse,
)

# Load variables from .env without overriding already-set system env vars.
load_dotenv(override=False)

logger = logging.getLogger(__name__)

DEFAULT_GEMINI_MODEL = "gemini-helium"
_PLACEHOLDER_API_KEYS = {
    "",
    "your_gemini_api_key_here",
    "your_api_key_here",
    "replace_with_your_api_key",
}

T = TypeVar("T", bound=BaseModel)


# ---------------------------------------------------------------------------
# Custom exceptions (mapped to HTTP status codes in ai_routes.py)
# ---------------------------------------------------------------------------

class AIModuleError(Exception):
    """Base exception for all errors raised by the DevBrief AI module."""


class AIValidationError(AIModuleError):
    """Raised when caller input is empty or invalid."""


class AIConfigurationError(AIModuleError):
    """Raised when Gemini API configuration (such as GEMINI_API_KEY) is missing."""


class AIServiceError(AIModuleError):
    """Raised when the Gemini API call fails due to network, quota, or server errors."""


class AIResponseParseError(AIModuleError):
    """Raised when Gemini returns an empty, malformed, or schema-invalid response."""


# ---------------------------------------------------------------------------
# Small text & list utilities
# ---------------------------------------------------------------------------

def normalize_text(value: str) -> str:
    """Normalize text for case-insensitive, punctuation-tolerant comparisons."""
    cleaned = re.sub(r"[^a-z0-9\s]", "", value.lower())
    return " ".join(cleaned.split())


def validate_client_message(client_message: str) -> str:
    """Ensure the incoming client message is a non-empty string."""
    if not isinstance(client_message, str) or not client_message.strip():
        raise AIValidationError("Client message cannot be empty.")
    return client_message.strip()


def dedupe_preserve_order(items: List[str]) -> List[str]:
    """Strip entries, drop blanks, and remove case-insensitive duplicates."""
    seen = set()
    result: List[str] = []
    for item in items:
        if not isinstance(item, str):
            continue
        cleaned = item.strip()
        if not cleaned:
            continue
        key = normalize_text(cleaned)
        if key and key not in seen:
            seen.add(key)
            result.append(cleaned)
    return result


def _strip_markdown_fences(raw_text: str) -> str:
    """Remove ```json ... ``` fences if a model wraps JSON inside Markdown."""
    text = raw_text.strip()
    match = re.match(r"^```(?:json)?\s*(.*?)\s*```$", text, flags=re.DOTALL | re.IGNORECASE)
    return match.group(1).strip() if match else text


# ---------------------------------------------------------------------------
# Gemini SDK client & shared structured generation helper
# ---------------------------------------------------------------------------

def get_gemini_model_name() -> str:
    """Return the configured Gemini model name from environment variables."""
    model_name = os.getenv("GEMINI_MODEL", DEFAULT_GEMINI_MODEL).strip()
    return model_name or DEFAULT_GEMINI_MODEL


def get_gemini_client() -> genai.Client:
    """
    Create and return an authenticated Google Gemini client.

    We initialize lazily instead of at module import time so the FastAPI app
    can start cleanly and return a clear 503 error if the API key is not set.
    """
    api_key = os.getenv("GEMINI_API_KEY", "").strip()
    if api_key.lower() in _PLACEHOLDER_API_KEYS:
        raise AIConfigurationError(
            "GEMINI_API_KEY is not configured. Set a valid Gemini API key in the .env file "
            "or as an environment variable."
        )
    return genai.Client(api_key=api_key)


def _parse_structured_response(interaction: object, response_schema: Type[T]) -> T:
    """
    Safely convert a Gemini Interactions API response into the expected Pydantic model.

    Handles failed/cancelled statuses, empty outputs, optional Markdown code fences,
    malformed JSON, and Pydantic schema validation errors.
    """
    status = getattr(interaction, "status", None)
    if status in {"failed", "cancelled"}:
        error_detail = getattr(interaction, "error", None) or f"status='{status}'"
        raise AIServiceError(f"Gemini interaction did not complete: {error_detail}")

    raw_text = getattr(interaction, "output_text", None)
    if not raw_text or not isinstance(raw_text, str) or not raw_text.strip():
        raise AIResponseParseError(
            "Gemini returned an empty response. The prompt may have been blocked or timed out."
        )

    cleaned_json = _strip_markdown_fences(raw_text)
    try:
        payload = json.loads(cleaned_json)
    except json.JSONDecodeError as exc:
        logger.error("Malformed JSON received from Gemini: %s", exc)
        raise AIResponseParseError(
            "Gemini returned malformed JSON that could not be parsed."
        ) from exc

    if not isinstance(payload, dict):
        raise AIResponseParseError(
            "Gemini returned unexpected JSON structure (expected a JSON object)."
        )

    try:
        return response_schema.model_validate(payload)
    except ValidationError as exc:
        logger.error("Gemini JSON failed Pydantic validation: %s", exc)
        raise AIResponseParseError(
            f"Gemini response did not match the required schema: {exc}"
        ) from exc


def generate_structured_response(
    prompt: str,
    system_instruction: str,
    response_schema: Type[T],
) -> T:
    """
    Call the Gemini Interactions API with structured JSON output and return a
    validated Pydantic model.
    """
    if not prompt or not prompt.strip():
        raise AIValidationError("Prompt cannot be empty.")

    client = get_gemini_client()
    model_name = get_gemini_model_name()

    try:
        interaction = client.interactions.create(
            model=model_name,
            system_instruction=system_instruction,
            input=prompt,
            # Stateless by default so client project descriptions are not retained server-side
            store=False,
            response_format={
                "type": "text",
                "mime_type": "application/json",
                "schema": response_schema.model_json_schema(),
            },
        )
    except Exception as exc:
        logger.exception("Gemini Interactions API call failed: %s", exc)
        raise AIServiceError(f"Failed to communicate with Gemini API: {exc}") from exc

    return _parse_structured_response(interaction, response_schema)


# ---------------------------------------------------------------------------
# Conversion & post-processing helpers
# ---------------------------------------------------------------------------

def _to_public_suggestions(raw: RawRequirementAnalysis) -> List[FeatureSuggestion]:
    """Convert raw LLM suggestions into FeatureSuggestion objects marked 'pending'."""
    seen = set()
    suggestions: List[FeatureSuggestion] = []
    for item in raw.feature_suggestions:
        key = normalize_text(item.name)
        if not key or key in seen:
            continue
        seen.add(key)
        suggestions.append(
            FeatureSuggestion(
                name=item.name.strip(),
                description=item.description.strip(),
                reason=item.reason.strip(),
                priority=item.priority,
                status="pending",
            )
        )
    return suggestions


def _to_analysis_response(raw: RawRequirementAnalysis) -> RequirementAnalysisResponse:
    """Normalize and wrap a RawRequirementAnalysis into the public response model."""
    return RequirementAnalysisResponse(
        project_type=raw.project_type.strip() or "Unspecified Software Project",
        project_summary=raw.project_summary.strip(),
        confirmed_requirements=dedupe_preserve_order(raw.confirmed_requirements),
        missing_requirements=dedupe_preserve_order(raw.missing_requirements),
        ambiguous_requirements=dedupe_preserve_order(raw.ambiguous_requirements),
        conflicting_requirements=dedupe_preserve_order(raw.conflicting_requirements),
        clarification_questions=dedupe_preserve_order(raw.clarification_questions),
        feature_suggestions=_to_public_suggestions(raw),
        functional_requirements=dedupe_preserve_order(raw.functional_requirements),
        non_functional_requirements=dedupe_preserve_order(raw.non_functional_requirements),
        user_roles=dedupe_preserve_order(raw.user_roles),
        expected_features=dedupe_preserve_order(raw.expected_features),
    )


def _apply_feedback_guarantees(
    analysis: RequirementAnalysisResponse,
    answers: List[ClientAnswer],
    feature_decisions: List[FeatureDecision],
    previous_analysis: Optional[RequirementAnalysisResponse],
) -> RequirementAnalysisResponse:
    """
    Enforce deterministic business rules in Python after Gemini reanalysis:
    1. Already-answered questions are never repeated.
    2. Accepted feature suggestions are guaranteed to be in confirmed_requirements
       and expected_features with status='accepted'.
    3. Rejected feature suggestions are marked status='rejected' and never kept as
       pending suggestions or newly added to confirmed_requirements.
    """
    # 1. Remove exact/normalized matches of already-answered questions
    answered_keys = {normalize_text(item.question) for item in answers}
    analysis.clarification_questions = [
        q for q in analysis.clarification_questions if normalize_text(q) not in answered_keys
    ]

    # 2. Build map of previous suggestion metadata + cumulative decisions
    suggestion_map: Dict[str, FeatureSuggestion] = {}
    if previous_analysis is not None:
        for prev in previous_analysis.feature_suggestions:
            key = normalize_text(prev.name)
            if key:
                suggestion_map[key] = prev.model_copy()

    # Apply explicit feature decisions (latest decision wins)
    accepted_names: List[str] = []
    rejected_keys = set()
    for decision in feature_decisions:
        key = normalize_text(decision.feature_name)
        if not key:
            continue
        status = "accepted" if decision.accepted else "rejected"
        if decision.accepted:
            accepted_names.append(decision.feature_name.strip())
            rejected_keys.discard(key)
        else:
            rejected_keys.add(key)

        if key in suggestion_map:
            suggestion_map[key].status = status
        else:
            suggestion_map[key] = FeatureSuggestion(
                name=decision.feature_name.strip(),
                description="Client-reviewed feature recommendation.",
                reason="Updated from explicit client decision during reanalysis.",
                priority="medium",
                status=status,
            )

    # Also carry forward any previously rejected/accepted keys
    for key, item in suggestion_map.items():
        if item.status == "rejected":
            rejected_keys.add(key)
        elif item.status == "accepted" and key not in {normalize_text(n) for n in accepted_names}:
            accepted_names.append(item.name)

    # Merge any newly generated suggestions that were NOT already accepted/rejected
    for new_item in analysis.feature_suggestions:
        key = normalize_text(new_item.name)
        if not key:
            continue
        if key in suggestion_map:
            # Preserve existing decision status for previously reviewed features
            existing = suggestion_map[key]
            if existing.status == "pending":
                suggestion_map[key] = new_item
        else:
            suggestion_map[key] = new_item

    analysis.feature_suggestions = list(suggestion_map.values())

    # 3. Guarantee accepted features appear in confirmed_requirements & expected_features
    if accepted_names:
        analysis.confirmed_requirements = dedupe_preserve_order(
            analysis.confirmed_requirements + accepted_names
        )
        analysis.expected_features = dedupe_preserve_order(
            analysis.expected_features + accepted_names
        )

    # 4. Ensure rejected feature names are not listed as accepted/expected additions
    #    unless they were already explicitly confirmed before being rejected.
    if rejected_keys:
        prev_confirmed_keys = (
            {normalize_text(r) for r in previous_analysis.confirmed_requirements}
            if previous_analysis is not None
            else set()
        )
        prev_expected_keys = (
            {normalize_text(r) for r in previous_analysis.expected_features}
            if previous_analysis is not None
            else set()
        )
        analysis.confirmed_requirements = [
            req
            for req in analysis.confirmed_requirements
            if normalize_text(req) not in (rejected_keys - prev_confirmed_keys)
        ]
        analysis.expected_features = [
            feat
            for feat in analysis.expected_features
            if normalize_text(feat) not in (rejected_keys - prev_expected_keys)
        ]

    return analysis


# ---------------------------------------------------------------------------
# Public module functions
# ---------------------------------------------------------------------------

def analyze_requirements(client_message: str) -> RequirementAnalysisResponse:
    """
    Analyze an unstructured client project message and return structured requirements.

    AI suggestions are strictly placed under `feature_suggestions` with `status='pending'`
    so they are never confused with confirmed client requirements.
    """
    cleaned_message = validate_client_message(client_message)
    prompt = build_analysis_prompt(cleaned_message)

    raw_analysis = generate_structured_response(
        prompt=prompt,
        system_instruction=REQUIREMENT_ANALYZER_SYSTEM_PROMPT,
        response_schema=RawRequirementAnalysis,
    )
    return _to_analysis_response(raw_analysis)


def reanalyze_requirements(
    client_message: str,
    answers: Optional[List[ClientAnswer]] = None,
    feature_decisions: Optional[List[FeatureDecision]] = None,
    previous_analysis: Optional[RequirementAnalysisResponse] = None,
) -> RequirementAnalysisResponse:
    """
    Update a requirement analysis after receiving client answers and feature decisions.
    """
    cleaned_message = validate_client_message(client_message)
    safe_answers = answers or []
    safe_decisions = feature_decisions or []

    prompt = build_reanalysis_prompt(
        client_message=cleaned_message,
        answers=safe_answers,
        feature_decisions=safe_decisions,
        previous_analysis=previous_analysis,
    )

    raw_analysis = generate_structured_response(
        prompt=prompt,
        system_instruction=REQUIREMENT_ANALYZER_SYSTEM_PROMPT,
        response_schema=RawRequirementAnalysis,
    )

    updated = _to_analysis_response(raw_analysis)
    return _apply_feedback_guarantees(
        analysis=updated,
        answers=safe_answers,
        feature_decisions=safe_decisions,
        previous_analysis=previous_analysis,
    )
