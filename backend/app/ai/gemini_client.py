"""Real Google Gemini API client with retry, timeout, and strict Pydantic validation.

NEVER returns hardcoded or fake AI responses. If GEMINI_API_KEY is missing,
unreachable, times out, or returns invalid JSON, raises clear HTTP 502/503/504 errors.
"""

from abc import ABC, abstractmethod
import base64
import json
import logging
import re
from typing import Any, Literal, TypeVar

import httpx
from pydantic import BaseModel, ConfigDict, Field, ValidationError

from app.utils.config import Settings, get_settings
from app.utils.exceptions import (
    BadGatewayError,
    GatewayTimeoutError,
    ServiceUnavailableError,
)

logger = logging.getLogger(__name__)
T = TypeVar("T", bound=BaseModel)


# --- Strictly validated AI output contracts ---
class AIRequirementItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    description: str = Field(..., min_length=3, max_length=2000)
    requirement_type: str = Field(default="Functional", max_length=60)
    status: Literal["confirmed", "missing", "unclear", "conflicting"]


class AIQuestionItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    question_key: str = Field(..., min_length=2, max_length=120)
    question_text: str = Field(..., min_length=5, max_length=1500)
    category: Literal["missing", "unclear", "conflicting"] = "missing"
    is_required: bool = True


class AIFeatureItem(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str = Field(..., min_length=2, max_length=200)
    description: str = Field(..., min_length=5, max_length=2000)
    reason: str = Field(default="", max_length=1000)
    priority: Literal["high", "medium", "low"] = "medium"


class AIAnalysisResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    intent: str = Field(..., min_length=3, max_length=500)
    summary: str = Field(..., min_length=5, max_length=3000)
    requirements: list[AIRequirementItem] = Field(default_factory=list)
    clarification_questions: list[AIQuestionItem] = Field(default_factory=list)
    recommended_features: list[AIFeatureItem] = Field(default_factory=list)


class AIBriefResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    title: str = Field(..., min_length=2, max_length=200)
    overview: str = Field(..., min_length=10, max_length=5000)
    problem_statement: str = Field(..., min_length=10, max_length=5000)
    objectives: list[str] = Field(default_factory=list)
    functional_requirements: list[str] = Field(default_factory=list)
    non_functional_requirements: list[str] = Field(default_factory=list)
    user_roles: list[str] = Field(default_factory=list)
    website_pages: list[str] = Field(default_factory=list)
    ui_ux_requirements: list[str] = Field(default_factory=list)
    technical_requirements: list[str] = Field(default_factory=list)
    scope: dict[str, Any] = Field(default_factory=dict)


class AIFeatureRecommendationsResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    recommended_features: list[AIFeatureItem] = Field(default_factory=list)


class AIChatProposedAction(BaseModel):
    """Explicit action suggested by AI chat — NEVER applied without developer click."""

    model_config = ConfigDict(extra="ignore")
    action_type: Literal[
        "add_requirement",
        "update_requirement",
        "delete_requirement",
        "add_feature",
        "update_feature",
        "delete_feature",
        "answer_question",
        "reanalyze",
        "recommend_features",
        "update_docs_demo",
    ]
    label: str = Field(..., min_length=2, max_length=160)
    target_id: int | None = None
    payload: dict[str, Any] = Field(default_factory=dict)


class AIChatResult(BaseModel):
    model_config = ConfigDict(extra="ignore")
    reply: str = Field(..., min_length=1, max_length=6000)
    proposed_actions: list[AIChatProposedAction] = Field(default_factory=list)


class AIBriefChatUpdateResult(BaseModel):
    """Gemini response for Screen 2 split-screen live chat + documentation editor."""

    model_config = ConfigDict(extra="ignore")
    reply: str = Field(..., min_length=1, max_length=4000)
    changed_sections: list[str] = Field(default_factory=list)
    updated_brief: AIBriefResult


class AIImageAnalysisResult(BaseModel):
    """Visual layout/palette/branding notes extracted by Gemini Vision."""

    model_config = ConfigDict(extra="ignore")
    summary: str = Field(..., min_length=5, max_length=2500)
    layout_notes: str = Field(default="", max_length=1000)
    color_palette: list[str] = Field(default_factory=list)
    branding_notes: str = Field(default="", max_length=1000)


class AIClientProtocol(ABC):
    @abstractmethod
    def analyze_project(
        self,
        *,
        title: str,
        category: str,
        original_description: str,
        existing_requirements: list[dict[str, str]],
        answered_questions: list[dict[str, str]],
    ) -> AIAnalysisResult:
        """Analyze requirements, detect gaps, generate dynamic questions & features."""

    @abstractmethod
    def generate_brief(
        self,
        *,
        title: str,
        category: str,
        original_description: str,
        confirmed_requirements: list[str],
        unresolved_requirements: list[str],
        qa_pairs: list[dict[str, str]],
        accepted_features: list[dict[str, str]],
        rejected_features: list[str],
    ) -> AIBriefResult:
        """Generate a structured 11-section brief from confirmed requirements."""

    @abstractmethod
    def recommend_more_features(
        self,
        *,
        title: str,
        category: str,
        original_description: str,
        confirmed_requirements: list[str],
        existing_features: list[dict[str, str]],
        focus: str = "",
    ) -> AIFeatureRecommendationsResult:
        """Suggest additional features without repeating existing ones."""

    @abstractmethod
    def chat_assistant(
        self,
        *,
        screen: str,
        user_message: str,
        chat_history: list[dict[str, str]],
        title: str,
        category: str,
        original_description: str,
        requirements: list[dict[str, Any]],
        questions: list[dict[str, Any]],
        features: list[dict[str, Any]],
        brief_summary: dict[str, Any] | None,
    ) -> AIChatResult:
        """Conversational AI assistant returning reply + explicit proposed actions."""

    @abstractmethod
    def chat_update_brief(
        self,
        *,
        user_message: str,
        chat_history: list[dict[str, str]],
        title: str,
        category: str,
        original_description: str,
        requirements: list[dict[str, Any]],
        current_brief: dict[str, Any] | None,
    ) -> AIBriefChatUpdateResult:
        """Create or update structured project documentation from a developer conversation."""

    @abstractmethod
    def analyze_reference_image(
        self,
        *,
        image_bytes: bytes,
        mime_type: str,
        filename: str,
    ) -> AIImageAnalysisResult:
        """Analyze an uploaded reference image for layout, colors, UI design, and branding."""


def _extract_json_object(raw_text: str) -> dict[str, Any]:
    """Strip optional markdown code fences and parse a JSON object."""
    cleaned = raw_text.strip()
    fence_match = re.search(r"```(?:json)?\s*(\{.*\})\s*```", cleaned, re.DOTALL)
    if fence_match:
        cleaned = fence_match.group(1)
    elif "{" in cleaned and "}" in cleaned:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        cleaned = cleaned[start : end + 1]
    parsed = json.loads(cleaned)
    if not isinstance(parsed, dict):
        raise ValueError("Expected a JSON object from AI model.")
    return parsed


class GeminiAIClient(AIClientProtocol):
    """Calls Google Gemini REST API with JSON output mode, retries, and validation."""

    def __init__(
        self,
        settings: Settings,
        transport: httpx.BaseTransport | None = None,
    ) -> None:
        self._api_key = settings.gemini_api_key.strip()
        self._model = settings.gemini_model.strip() or "gemini-flash-lite-latest"
        self._timeout = settings.ai_timeout_seconds
        self._max_retries = settings.ai_max_retries
        self._transport = transport

    def _endpoint(self) -> str:
        return (
            f"https://generativelanguage.googleapis.com/v1beta/models/"
            f"{self._model}:generateContent"
        )

    def _call_gemini_json(self, prompt: str, schema_cls: type[T]) -> T:
        if not self._api_key:
            raise ServiceUnavailableError(
                message=(
                    "Gemini AI API key is not configured. Set GEMINI_API_KEY in "
                    "backend/.env (get a key from Google AI Studio) and restart the server."
                ),
                code="AI_NOT_CONFIGURED",
            )

        body = {
            "contents": [{"parts": [{"text": prompt}]}],
            "generationConfig": {
                "temperature": 0.2,
                "responseMimeType": "application/json",
            },
        }
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": self._api_key,
        }

        last_error: Exception | None = None
        for attempt in range(self._max_retries + 1):
            try:
                with httpx.Client(
                    timeout=httpx.Timeout(self._timeout),
                    transport=self._transport,
                ) as client:
                    response = client.post(self._endpoint(), json=body, headers=headers)
            except httpx.TimeoutException as exc:
                last_error = exc
                logger.warning("Gemini request timed out (attempt %d)", attempt + 1)
                if attempt == self._max_retries:
                    raise GatewayTimeoutError(
                        message="Gemini AI service timed out. Please try again.",
                        code="AI_TIMEOUT",
                    ) from exc
                continue
            except httpx.RequestError as exc:
                last_error = exc
                logger.warning("Gemini network error (attempt %d): %s", attempt + 1, exc.__class__.__name__)
                if attempt == self._max_retries:
                    raise ServiceUnavailableError(
                        message="Unable to reach Gemini AI service right now.",
                        code="AI_UNAVAILABLE",
                    ) from exc
                continue

            if response.status_code >= 500:
                logger.warning("Gemini 5xx error %s (attempt %d)", response.status_code, attempt + 1)
                if attempt == self._max_retries:
                    raise ServiceUnavailableError(
                        message="Gemini AI service is temporarily unavailable.",
                        code="AI_UNAVAILABLE",
                        details={"upstream_status": response.status_code},
                    )
                continue

            if response.status_code < 200 or response.status_code >= 300:
                raise BadGatewayError(
                    message="Gemini AI service rejected the request. Check GEMINI_API_KEY and GEMINI_MODEL.",
                    code="AI_BAD_STATUS",
                    details={"upstream_status": response.status_code},
                )

            try:
                envelope = response.json()
                text_out = envelope["candidates"][0]["content"]["parts"][0]["text"]
                parsed = _extract_json_object(text_out)
                return schema_cls.model_validate(parsed)
            except (KeyError, IndexError, TypeError, ValueError, ValidationError) as exc:
                last_error = exc
                logger.warning("Gemini invalid JSON/schema (attempt %d)", attempt + 1)
                if attempt == self._max_retries:
                    raise BadGatewayError(
                        message="Gemini AI returned invalid or incomplete JSON that failed validation.",
                        code="AI_INVALID_RESPONSE",
                    ) from exc
                continue

        raise ServiceUnavailableError(
            message=f"Gemini AI request failed: {last_error.__class__.__name__ if last_error else 'unknown'}.",
            code="AI_UNAVAILABLE",
        )

    def analyze_project(
        self,
        *,
        title: str,
        category: str,
        original_description: str,
        existing_requirements: list[dict[str, str]],
        answered_questions: list[dict[str, str]],
    ) -> AIAnalysisResult:
        answered_block = json.dumps(answered_questions, ensure_ascii=False)
        existing_block = json.dumps(existing_requirements, ensure_ascii=False)
        prompt = f"""
You are a senior software requirements analyst for DevBrief.
Analyze the client's website idea and return ONLY valid JSON matching this schema:
{{
  "intent": "one-sentence summary of the client's core intent",
  "summary": "concise analysis overview",
  "requirements": [
    {{
      "description": "specific requirement statement",
      "requirement_type": "Functional | Non-Functional | Content | Technical | Business Rule",
      "status": "confirmed | missing | unclear | conflicting"
    }}
  ],
  "clarification_questions": [
    {{
      "question_key": "short_unique_snake_case_key",
      "question_text": "clear question to resolve a missing, unclear, or conflicting item",
      "category": "missing | unclear | conflicting",
      "is_required": true
    }}
  ],
  "recommended_features": [
    {{
      "name": "Feature Name",
      "description": "What this feature does",
      "reason": "Why it fits this category",
      "priority": "high | medium | low"
    }}
  ]
}}

Rules:
- STRICT NO-ASSUMPTION PROTECTION: Never invent pages, features, dates, budgets, or responsibilities that were not stated.
- NEVER mark a requirement as "confirmed" unless explicitly stated in the project description or confirmed answers.
- Classify vague terms (modern, simple, professional, user-friendly, quickly, ASAP, attractive, advanced, best, high quality) as "unclear" when they lack measurable context.
- Mark important omitted details (e.g., deadline, budget, responsibilities, payments, login) as "missing".
- NEVER repeat any question whose topic is already covered in Answered Questions.
- Generate 3 to 5 short, simple, plain-language clarification questions directly relevant to the project description (avoid complicated technical jargon, acronyms, or warning language).
- Focus questions on practical user choices (e.g., online booking/ordering, payments, login/accounts, preferred look & feel, key pages, or mobile priority).
- Suggest 4 to 7 relevant features suited to the category (kept strictly separate from confirmed requirements).

Project Title: {title}
Category: {category}
Original Description: {original_description}
Existing Requirements: {existing_block}
Answered Questions: {answered_block}
""".strip()
        return self._call_gemini_json(prompt, AIAnalysisResult)

    def generate_brief(
        self,
        *,
        title: str,
        category: str,
        original_description: str,
        confirmed_requirements: list[str],
        unresolved_requirements: list[str],
        qa_pairs: list[dict[str, str]],
        accepted_features: list[dict[str, str]],
        rejected_features: list[str],
    ) -> AIBriefResult:
        prompt = f"""
You are a senior software architect creating a developer-ready Project Brief for DevBrief.
Return ONLY valid JSON matching this exact schema:
{{
  "title": "{title}",
  "overview": "concise project overview",
  "problem_statement": "clear problem statement",
  "objectives": ["..."],
  "functional_requirements": ["..."],
  "non_functional_requirements": ["..."],
  "user_roles": ["..."],
  "website_pages": ["..."],
  "ui_ux_requirements": ["..."],
  "technical_requirements": ["..."],
  "scope": {{
    "included": ["..."],
    "excluded": ["..."],
    "open_questions": ["..."]
  }}
}}

Rules:
- STRICT NO-ASSUMPTION PROTECTION: Build functional_requirements and objectives ONLY from confirmed requirements, confirmed answers, and explicitly accepted features.
- Never invent pages, features, deadlines, budgets, or responsibilities. Use "To be confirmed" for unresolved details.
- Place rejected features strictly inside scope.excluded.
- Never claim unresolved items are confirmed; list them under scope.open_questions if any remain.

Category: {category}
Original Description: {original_description}
Confirmed Requirements: {json.dumps(confirmed_requirements, ensure_ascii=False)}
Unresolved Requirements: {json.dumps(unresolved_requirements, ensure_ascii=False)}
Q&A History: {json.dumps(qa_pairs, ensure_ascii=False)}
Accepted Features: {json.dumps(accepted_features, ensure_ascii=False)}
Rejected Features: {json.dumps(rejected_features, ensure_ascii=False)}
""".strip()
        return self._call_gemini_json(prompt, AIBriefResult)

    def recommend_more_features(
        self,
        *,
        title: str,
        category: str,
        original_description: str,
        confirmed_requirements: list[str],
        existing_features: list[dict[str, str]],
        focus: str = "",
    ) -> AIFeatureRecommendationsResult:
        prompt = f"""
You are a senior product strategist for DevBrief.
Suggest 3 to 5 NEW website features that are NOT already in Existing Features.
Return ONLY valid JSON matching this schema:
{{
  "recommended_features": [
    {{
      "name": "Feature Name",
      "description": "Clear description of what the feature does",
      "reason": "Why it adds value given the confirmed requirements",
      "priority": "high | medium | low"
    }}
  ]
}}

Rules:
- Do NOT repeat any feature name already listed in Existing Features.
- Keep suggestions realistic, concrete, and tailored to the category and focus note.

Project Title: {title}
Category: {category}
Original Description: {original_description}
Confirmed Requirements: {json.dumps(confirmed_requirements, ensure_ascii=False)}
Existing Features: {json.dumps(existing_features, ensure_ascii=False)}
Developer Focus Note: {focus or 'General valuable improvements'}
""".strip()
        return self._call_gemini_json(prompt, AIFeatureRecommendationsResult)

    def chat_assistant(
        self,
        *,
        screen: str,
        user_message: str,
        chat_history: list[dict[str, str]],
        title: str,
        category: str,
        original_description: str,
        requirements: list[dict[str, Any]],
        questions: list[dict[str, Any]],
        features: list[dict[str, Any]],
        brief_summary: dict[str, Any] | None,
    ) -> AIChatResult:
        prompt = f"""
You are DevBrief's dynamic AI project assistant helping a developer manage requirements, features, documentation, and demo previews across all three screens.
The developer is currently viewing: {screen}.

Return ONLY valid JSON matching this schema:
{{
  "reply": "Helpful, concise response explaining your advice, dependencies, impacts, or proposed updates.",
  "proposed_actions": [
    {{
      "action_type": "add_requirement | update_requirement | delete_requirement | add_feature | update_feature | delete_feature | answer_question | reanalyze | recommend_features | update_docs_demo",
      "label": "Short button label describing the exact action",
      "target_id": 123,
      "payload": {{}}
    }}
  ]
}}

Payload formats per action_type:
- add_requirement: {{"description": "...", "requirement_type": "Functional", "status": "confirmed | missing | unclear | conflicting"}}
- update_requirement: target_id=requirement.id, payload={{"description": "...", "status": "confirmed | missing | unclear | conflicting"}}
- delete_requirement: target_id=requirement.id, payload={{}}
- add_feature: {{"name": "...", "description": "...", "priority": "high | medium | low"}}
- update_feature: target_id=feature.id, payload={{"name": "...", "description": "...", "priority": "high | medium | low", "selection": "yes | no | pending"}}
- delete_feature: target_id=feature.id, payload={{}}
- answer_question: target_id=question.id, payload={{"answer_text": "..."}}
- reanalyze: target_id=null, payload={{}}
- recommend_features: target_id=null, payload={{"focus": "..."}}
- update_docs_demo: target_id=null, payload={{}}

Strict rules:
- NEVER assume AI ideas are confirmed client facts. If a requirement comes from later client input, propose status "confirmed"; if it is an AI suggestion or unresolved idea, propose "unclear" or "missing".
- NEVER modify the original client description.
- Use ONLY exact numeric IDs present in Requirements, Questions, or Features below for target_id.
- Propose actions ONLY when the user asks to add/edit/remove/answer/reanalyze/recommend/update. For pure discussion questions (e.g., dependencies or implementation advice), return an empty proposed_actions list.

Project Title: {title}
Category: {category}
Original Client Message (Immutable): {original_description}
Current Requirements: {json.dumps(requirements, ensure_ascii=False)}
Clarification Questions: {json.dumps(questions, ensure_ascii=False)}
Features: {json.dumps(features, ensure_ascii=False)}
Latest Brief Summary: {json.dumps(brief_summary, ensure_ascii=False)}
Recent Chat History: {json.dumps(chat_history[-10:], ensure_ascii=False)}
Developer Message: {user_message}
""".strip()
        return self._call_gemini_json(prompt, AIChatResult)

    def chat_update_brief(
        self,
        *,
        user_message: str,
        chat_history: list[dict[str, str]],
        title: str,
        category: str,
        original_description: str,
        requirements: list[dict[str, Any]],
        current_brief: dict[str, Any] | None,
    ) -> AIBriefChatUpdateResult:
        prompt = f"""
You are DevBrief's AI documentation architect working side-by-side with a developer in a live editable documentation editor.
Understand the developer's latest message, preserve any manual edits already present in Current Brief Draft, and return ONLY valid JSON matching this schema:
{{
  "reply": "Clear summary of what you updated in the documentation (or answer to the developer's question).",
  "changed_sections": ["Overview", "Functional Requirements", "Website Pages"],
  "updated_brief": {{
    "title": "{title}",
    "overview": "concise project overview",
    "problem_statement": "clear problem statement",
    "objectives": ["..."],
    "functional_requirements": ["..."],
    "non_functional_requirements": ["..."],
    "user_roles": ["..."],
    "website_pages": ["..."],
    "ui_ux_requirements": ["..."],
    "technical_requirements": ["..."],
    "scope": {{
      "included": ["..."],
      "excluded": ["..."],
      "open_questions": ["..."]
    }}
  }}
}}

Rules:
- ALWAYS preserve existing manual edits in Current Brief Draft unless the developer explicitly asks to remove or change them.
- If Current Brief Draft is null, generate a complete, realistic 11-section specification from the Original Description and Requirements.
- If the developer asks to add a feature (e.g., payments, auth, booking, notifications, dashboards), add it cleanly to functional_requirements, website_pages (if applicable), technical_requirements (if applicable), and scope.included.
- Keep updated_brief structured, concise, and developer-ready.
- Never alter the original description.

Project Title: {title}
Category: {category}
Original Description: {original_description}
Requirements Context: {json.dumps(requirements, ensure_ascii=False)}
Current Brief Draft: {json.dumps(current_brief, ensure_ascii=False)}
Recent Conversation: {json.dumps(chat_history[-10:], ensure_ascii=False)}
Developer Message: {user_message}
""".strip()
        return self._call_gemini_json(prompt, AIBriefChatUpdateResult)

    def analyze_reference_image(
        self,
        *,
        image_bytes: bytes,
        mime_type: str,
        filename: str,
    ) -> AIImageAnalysisResult:
        if not self._api_key:
            raise ServiceUnavailableError(
                message="Gemini AI API key is not configured.",
                code="AI_NOT_CONFIGURED",
            )
        b64 = base64.b64encode(image_bytes).decode("ascii")
        prompt = (
            f"Analyze this website design reference image ('{filename}') for a developer. "
            "Describe layout structure, color palette hex/names, typography/UI style, logo/branding references, "
            "and visible page sections. Return ONLY valid JSON matching: "
            '{"summary": "...", "layout_notes": "...", "color_palette": ["#..."], "branding_notes": "..."}'
        )
        body = {
            "contents": [
                {
                    "parts": [
                        {"text": prompt},
                        {"inlineData": {"mimeType": mime_type, "data": b64}},
                    ]
                }
            ],
            "generationConfig": {
                "temperature": 0.2,
                "responseMimeType": "application/json",
            },
        }
        headers = {
            "Content-Type": "application/json",
            "x-goog-api-key": self._api_key,
        }
        try:
            with httpx.Client(timeout=httpx.Timeout(self._timeout), transport=self._transport) as client:
                response = client.post(self._endpoint(), json=body, headers=headers)
        except httpx.TimeoutException as exc:
            raise GatewayTimeoutError("Gemini Vision request timed out.", code="AI_TIMEOUT") from exc
        except httpx.RequestError as exc:
            raise ServiceUnavailableError("Unable to reach Gemini Vision.", code="AI_UNAVAILABLE") from exc
        if response.status_code < 200 or response.status_code >= 300:
            raise BadGatewayError("Gemini Vision rejected the image request.", code="AI_BAD_STATUS")
        try:
            envelope = response.json()
            text_out = envelope["candidates"][0]["content"]["parts"][0]["text"]
            return AIImageAnalysisResult.model_validate(_extract_json_object(text_out))
        except (KeyError, IndexError, TypeError, ValueError, ValidationError) as exc:
            raise BadGatewayError("Gemini Vision returned invalid JSON.", code="AI_INVALID_RESPONSE") from exc


def get_ai_client() -> AIClientProtocol:
    """FastAPI dependency returning the configured Gemini AI client."""
    return GeminiAIClient(settings=get_settings())
