"""
System prompts and prompt templates for the DevBrief AI module.

Centralizing prompts makes prompt engineering easy to inspect, tune,
and evaluate independently from API and SDK logic.
"""

from __future__ import annotations

import json
from typing import List, Optional

from ai_schemas import (
    ClientAnswer,
    FeatureDecision,
    RequirementAnalysisResponse,
)

# ---------------------------------------------------------------------------
# System instructions
# ---------------------------------------------------------------------------

REQUIREMENT_ANALYZER_SYSTEM_PROMPT = """\
You are a senior software requirements analyst working for DevBrief, an AI-powered
software and website development platform.

Your job is to convert unstructured, informal, or incomplete client project messages
into clear, accurate, structured software requirements.

STRICT RULES (never break these):
1. Do NOT invent or assume requirements. Only put items inside `confirmed_requirements`
   and `expected_features` if the client explicitly stated them (or explicitly accepted
   them in a reanalysis step).
2. Classify gaps accurately into three separate categories:
   - `missing_requirements`: Important details the client did NOT mention (e.g., payment
     gateway, user authentication, hosting/deployment needs, admin panel, target platform,
     content management, notifications, privacy/security expectations).
   - `ambiguous_requirements`: Requirements the client DID mention, but vaguely or
     subjectively (e.g., "modern design", "fast website", "simple booking", "support
     all payments", "reasonable price").
   - `conflicting_requirements`: Statements in the client message that directly
     contradict each other (e.g., "static informational site" AND "live online checkout",
     or "no user accounts" AND "personal order history dashboard"). Leave empty if no
     genuine contradiction exists.
3. Keep `functional_requirements` grounded in explicitly requested capabilities and
   `non_functional_requirements` grounded in explicitly stated quality goals (or clearly
   labeled as empty if none were stated). Do NOT sneak AI suggestions into these lists.
4. Put `user_roles` that are explicitly stated or directly entailed by explicitly stated
   workflows (e.g., if the client asks for customers to place orders, "Customer" is valid).
5. Generate clear, concise, non-repetitive `clarification_questions` directly tied to
   the missing, ambiguous, and conflicting items. Phrase them so a non-technical client
   can answer them easily.
6. Put helpful, domain-relevant extra ideas ONLY in `feature_suggestions`. These are
   optional recommendations — NEVER treat them as confirmed requirements.
7. Be concise, practical, and return strictly valid JSON matching the requested schema.
"""

QUESTION_GENERATOR_SYSTEM_PROMPT = """\
You are an expert business analyst for DevBrief. Your task is to write intelligent,
project-specific clarification questions that help clarify unclear client requirements.

RULES:
1. Prioritize `conflicting` gaps first, then `missing` and `ambiguous` gaps that most
   affect scope, architecture, timeline, or cost.
2. Tailor every question to the client's exact project domain.
3. NEVER repeat or paraphrase a question that has already been answered in the previous
   answers list. Treat answered topics as resolved unless an answer itself creates a new
   conflict or ambiguity.
4. Write questions in plain, friendly language a non-technical client understands.
5. Where helpful, provide 2 to 4 short `suggested_options` (e.g., ["Credit/Debit Cards",
   "UPI", "Cash on Delivery", "Not needed"]). Leave `suggested_options` empty for purely
   open-ended questions.
6. Return strictly valid JSON matching the requested schema.
"""

FEATURE_RECOMMENDER_SYSTEM_PROMPT = """\
You are a product strategist for DevBrief. Given a client's project description,
recommend useful, realistic features tailored to the project type.

RULES:
1. Recommend features that genuinely add value for this specific project type (for
   example, for a restaurant: online food ordering, table reservations, order tracking,
   payment integration, customer accounts, admin menu dashboard).
2. Do NOT recommend features that are already listed under confirmed requirements.
3. Do NOT recommend features that are listed under rejected features (or close synonyms).
4. Explain briefly what each feature does (`description`) and why it fits THIS project
   (`reason`).
5. Assign a realistic priority (`high`, `medium`, or `low`) based on typical business value.
6. These are suggestions only — do NOT describe them as mandatory or already approved.
7. Return strictly valid JSON matching the requested schema.
"""


# ---------------------------------------------------------------------------
# Prompt builders
# ---------------------------------------------------------------------------

def build_analysis_prompt(client_message: str) -> str:
    """Build the user prompt for initial requirement analysis."""
    return (
        "Analyze the following client project message and extract structured software "
        "requirements, gap classifications, clarification questions, and optional "
        "feature suggestions.\n\n"
        f"CLIENT MESSAGE:\n\"\"\"\n{client_message.strip()}\n\"\"\"\n\n"
        "Remember: ONLY explicitly stated facts belong in `confirmed_requirements`. "
        "Put missing details, vague phrases, and contradictions in their respective "
        "gap lists, and put unrequested ideas strictly in `feature_suggestions`."
    )


def build_question_generation_prompt(
    client_message: str,
    previous_answers: List[ClientAnswer],
    missing_requirements: List[str],
    ambiguous_requirements: List[str],
    conflicting_requirements: List[str],
    max_questions: int,
) -> str:
    """Build the prompt for dynamic, context-aware clarification questions."""
    answers_text = (
        "\n".join(f"- Q: {a.question}\n  A: {a.answer}" for a in previous_answers)
        if previous_answers
        else "None yet."
    )
    missing_text = "\n".join(f"- {item}" for item in missing_requirements) or "None provided."
    ambiguous_text = "\n".join(f"- {item}" for item in ambiguous_requirements) or "None provided."
    conflicting_text = "\n".join(f"- {item}" for item in conflicting_requirements) or "None provided."

    return (
        f"Generate up to {max_questions} clarification questions for the following project.\n\n"
        f"CLIENT MESSAGE:\n\"\"\"\n{client_message.strip()}\n\"\"\"\n\n"
        f"KNOWN MISSING REQUIREMENTS:\n{missing_text}\n\n"
        f"KNOWN AMBIGUOUS REQUIREMENTS:\n{ambiguous_text}\n\n"
        f"KNOWN CONFLICTING REQUIREMENTS:\n{conflicting_text}\n\n"
        f"PREVIOUSLY ANSWERED QUESTIONS (DO NOT REPEAT THESE):\n{answers_text}\n\n"
        "Focus strictly on remaining unresolved gaps, adapting questions to the client's "
        "answers above."
    )


def build_feature_suggestion_prompt(
    client_message: str,
    project_type: Optional[str],
    confirmed_requirements: List[str],
    rejected_features: List[str],
    max_suggestions: int,
) -> str:
    """Build the prompt for generating tailored feature recommendations."""
    confirmed_text = (
        "\n".join(f"- {item}" for item in confirmed_requirements)
        if confirmed_requirements
        else "None provided."
    )
    rejected_text = (
        "\n".join(f"- {item}" for item in rejected_features)
        if rejected_features
        else "None."
    )
    type_hint = project_type.strip() if project_type and project_type.strip() else "Detect from client message"

    return (
        f"Suggest up to {max_suggestions} relevant, non-redundant features for this project.\n\n"
        f"PROJECT TYPE HINT: {type_hint}\n\n"
        f"CLIENT MESSAGE:\n\"\"\"\n{client_message.strip()}\n\"\"\"\n\n"
        f"ALREADY CONFIRMED REQUIREMENTS (DO NOT DUPLICATE):\n{confirmed_text}\n\n"
        f"REJECTED FEATURES (DO NOT SUGGEST AGAIN):\n{rejected_text}\n"
    )


def build_reanalysis_prompt(
    client_message: str,
    answers: List[ClientAnswer],
    feature_decisions: List[FeatureDecision],
    previous_analysis: Optional[RequirementAnalysisResponse],
) -> str:
    """Build the prompt for updating requirement analysis after client feedback."""
    answers_text = (
        "\n".join(f"- Q: {a.question}\n  A: {a.answer}" for a in answers)
        if answers
        else "No new answers provided."
    )

    accepted = [d.feature_name for d in feature_decisions if d.accepted]
    rejected = [d.feature_name for d in feature_decisions if not d.accepted]

    accepted_text = "\n".join(f"- {name}" for name in accepted) or "None."
    rejected_text = "\n".join(f"- {name}" for name in rejected) or "None."

    prev_json = (
        json.dumps(previous_analysis.model_dump(), indent=2)
        if previous_analysis is not None
        else "None provided."
    )

    return (
        "Update the DevBrief software requirement analysis using the original client "
        "message, the client's clarification answers, and the client's decisions on "
        "suggested features.\n\n"
        f"ORIGINAL CLIENT MESSAGE:\n\"\"\"\n{client_message.strip()}\n\"\"\"\n\n"
        f"PREVIOUS ANALYSIS (JSON):\n{prev_json}\n\n"
        f"CLIENT ANSWERS:\n{answers_text}\n\n"
        f"ACCEPTED FEATURE SUGGESTIONS (ADD TO confirmed_requirements AND expected_features):\n"
        f"{accepted_text}\n\n"
        f"REJECTED FEATURE SUGGESTIONS (DO NOT ADD TO confirmed_requirements OR RE-SUGGEST):\n"
        f"{rejected_text}\n\n"
        "UPDATE RULES:\n"
        "1. Incorporate clear client answers into `confirmed_requirements` (and "
        "`functional_requirements` / `non_functional_requirements` / `user_roles` / "
        "`expected_features` where appropriate).\n"
        "2. Remove gaps from `missing_requirements`, `ambiguous_requirements`, and "
        "`conflicting_requirements` once clearly resolved by the answers.\n"
        "3. If a client answer explicitly says they do NOT want something, record that "
        "constraint in `confirmed_requirements` (e.g., 'No online payment required') and "
        "do NOT keep asking about it.\n"
        "4. If an answer contradicts an earlier statement, move it into "
        "`conflicting_requirements` and ask a targeted follow-up question.\n"
        "5. Do NOT repeat clarification questions that the client has already answered.\n"
        "6. Only include new, unreviewed ideas in `feature_suggestions`; do NOT add "
        "rejected features back into `feature_suggestions`.\n"
    )
