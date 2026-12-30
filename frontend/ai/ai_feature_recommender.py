"""
AI Feature Recommender module for DevBrief.

Suggests relevant, domain-specific features based on the client's project type
and description. Every returned recommendation starts with `status='pending'`
so that only explicitly accepted features become confirmed requirements.
"""

from __future__ import annotations

from typing import List, Optional

from ai_prompts import (
    FEATURE_RECOMMENDER_SYSTEM_PROMPT,
    build_feature_suggestion_prompt,
)
from ai_requirement_analyzer import (
    dedupe_preserve_order,
    generate_structured_response,
    normalize_text,
    validate_client_message,
)
from ai_schemas import (
    FeatureSuggestion,
    RawFeatureRecommendations,
    SuggestionsResponse,
)


def recommend_features(
    client_message: str,
    project_type: Optional[str] = None,
    confirmed_requirements: Optional[List[str]] = None,
    rejected_features: Optional[List[str]] = None,
    max_suggestions: int = 6,
) -> SuggestionsResponse:
    """
    Generate relevant, non-redundant feature recommendations for a project.

    Args:
        client_message: Client project description.
        project_type: Optional project type hint (e.g., 'Restaurant Website').
        confirmed_requirements: Already-confirmed requirements to avoid duplicating.
        rejected_features: Features previously rejected by the client.
        max_suggestions: Maximum number of suggestions to return (1-15).

    Returns:
        SuggestionsResponse containing pending FeatureSuggestion objects.
    """
    cleaned_message = validate_client_message(client_message)
    safe_confirmed = dedupe_preserve_order(confirmed_requirements or [])
    safe_rejected = dedupe_preserve_order(rejected_features or [])
    clamped_max = max(1, min(int(max_suggestions), 15))

    prompt = build_feature_suggestion_prompt(
        client_message=cleaned_message,
        project_type=project_type,
        confirmed_requirements=safe_confirmed,
        rejected_features=safe_rejected,
        max_suggestions=clamped_max,
    )

    raw_result = generate_structured_response(
        prompt=prompt,
        system_instruction=FEATURE_RECOMMENDER_SYSTEM_PROMPT,
        response_schema=RawFeatureRecommendations,
    )

    # Filter out duplicates, already-confirmed requirements, and rejected features
    blocked_keys = {normalize_text(item) for item in safe_confirmed + safe_rejected}
    seen_keys = set(blocked_keys)

    suggestions: List[FeatureSuggestion] = []
    for item in raw_result.feature_suggestions:
        name = item.name.strip()
        key = normalize_text(name)
        if not name or not key or key in seen_keys:
            continue
        seen_keys.add(key)

        suggestions.append(
            FeatureSuggestion(
                name=name,
                description=item.description.strip(),
                reason=item.reason.strip(),
                priority=item.priority,
                status="pending",
            )
        )

        if len(suggestions) >= clamped_max:
            break

    return SuggestionsResponse(
        project_type=raw_result.project_type.strip() or (project_type or "Unspecified Software Project"),
        feature_suggestions=suggestions,
    )
