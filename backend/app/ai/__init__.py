"""AI/NLP package."""

from app.ai.gemini_client import (
    AIAnalysisResult,
    AIBriefChatUpdateResult,
    AIBriefResult,
    AIChatProposedAction,
    AIChatResult,
    AIClientProtocol,
    AIFeatureRecommendationsResult,
    AIImageAnalysisResult,
    GeminiAIClient,
    get_ai_client,
)

__all__ = [
    "AIAnalysisResult",
    "AIBriefChatUpdateResult",
    "AIBriefResult",
    "AIChatProposedAction",
    "AIChatResult",
    "AIClientProtocol",
    "AIFeatureRecommendationsResult",
    "AIImageAnalysisResult",
    "GeminiAIClient",
    "get_ai_client",
]
