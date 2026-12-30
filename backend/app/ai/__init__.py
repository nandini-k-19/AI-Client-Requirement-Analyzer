"""AI/NLP package."""

from app.ai.gemini_client import (
    AIAnalysisResult,
    AIBriefResult,
    AIChatProposedAction,
    AIChatResult,
    AIClientProtocol,
    AIFeatureRecommendationsResult,
    GeminiAIClient,
    get_ai_client,
)

__all__ = [
    "AIAnalysisResult",
    "AIBriefResult",
    "AIChatProposedAction",
    "AIChatResult",
    "AIClientProtocol",
    "AIFeatureRecommendationsResult",
    "GeminiAIClient",
    "get_ai_client",
]
