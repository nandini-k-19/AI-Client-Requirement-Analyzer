"""
Dynamic AI Clarification Question Generator for DevBrief.

Generates project-specific questions targeting missing, ambiguous, and
conflicting requirements while avoiding any question that has already been answered.
"""

from __future__ import annotations

from typing import List, Optional

from ai_prompts import (
    QUESTION_GENERATOR_SYSTEM_PROMPT,
    build_question_generation_prompt,
)
from ai_requirement_analyzer import (
    dedupe_preserve_order,
    generate_structured_response,
    normalize_text,
    validate_client_message,
)
from ai_schemas import (
    ClarificationQuestion,
    ClientAnswer,
    QuestionsResponse,
    RawQuestionGeneration,
)


def generate_clarification_questions(
    client_message: str,
    previous_answers: Optional[List[ClientAnswer]] = None,
    missing_requirements: Optional[List[str]] = None,
    ambiguous_requirements: Optional[List[str]] = None,
    conflicting_requirements: Optional[List[str]] = None,
    max_questions: int = 6,
) -> QuestionsResponse:
    """
    Generate dynamic, non-repetitive clarification questions for a client project.

    Args:
        client_message: Original unstructured client project message.
        previous_answers: Questions and answers already provided by the client.
        missing_requirements: Optional known missing requirements.
        ambiguous_requirements: Optional known ambiguous requirements.
        conflicting_requirements: Optional known conflicting requirements.
        max_questions: Maximum number of questions to return (1-15).

    Returns:
        QuestionsResponse with both flat strings and categorized question metadata.
    """
    cleaned_message = validate_client_message(client_message)
    safe_answers = previous_answers or []
    safe_missing = dedupe_preserve_order(missing_requirements or [])
    safe_ambiguous = dedupe_preserve_order(ambiguous_requirements or [])
    safe_conflicting = dedupe_preserve_order(conflicting_requirements or [])
    clamped_max = max(1, min(int(max_questions), 15))

    prompt = build_question_generation_prompt(
        client_message=cleaned_message,
        previous_answers=safe_answers,
        missing_requirements=safe_missing,
        ambiguous_requirements=safe_ambiguous,
        conflicting_requirements=safe_conflicting,
        max_questions=clamped_max,
    )

    raw_result = generate_structured_response(
        prompt=prompt,
        system_instruction=QUESTION_GENERATOR_SYSTEM_PROMPT,
        response_schema=RawQuestionGeneration,
    )

    # Safety filter in Python: never repeat already-answered or duplicate questions
    blocked_keys = {normalize_text(item.question) for item in safe_answers}
    seen_keys = set(blocked_keys)

    detailed_questions: List[ClarificationQuestion] = []
    flat_questions: List[str] = []

    for item in raw_result.questions:
        question_text = item.question.strip()
        key = normalize_text(question_text)
        if not question_text or not key or key in seen_keys:
            continue
        seen_keys.add(key)

        detailed_questions.append(
            ClarificationQuestion(
                id=f"Q{len(detailed_questions) + 1}",
                question=question_text,
                category=item.category,
                related_requirement=item.related_requirement.strip(),
                suggested_options=dedupe_preserve_order(item.suggested_options),
            )
        )
        flat_questions.append(question_text)

        if len(detailed_questions) >= clamped_max:
            break

    return QuestionsResponse(
        project_type=raw_result.project_type.strip() or "Unspecified Software Project",
        clarification_questions=flat_questions,
        detailed_questions=detailed_questions,
    )
