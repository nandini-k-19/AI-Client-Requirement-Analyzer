# DevBrief – AI Integration & NLP Module

This module handles AI-powered requirement analysis, gap detection, dynamic clarification question generation, and feature recommendations for **DevBrief** using the official **Google Gemini Python SDK (`google-genai`)**, **Pydantic**, and **FastAPI**.

> Scope: AI Integration, NLP, and Generative AI only (no frontend UI, database, or website generator).

## Module Structure

| File | Responsibility |
| --- | --- |
| `ai_schemas.py` | Pydantic request/response models and input validation |
| `ai_prompts.py` | System instructions and prompt engineering templates |
| `ai_requirement_analyzer.py` | Gemini client setup, safe JSON parsing, `/analyze` & `/reanalyze` logic |
| `ai_question_generator.py` | Dynamic, non-repetitive clarification question generator |
| `ai_feature_recommender.py` | Project-specific feature recommendation module |
| `ai_routes.py` | FastAPI `router` (for backend integration) + standalone `app` |
| `.env` | Environment variables (`GEMINI_API_KEY`, optional `GEMINI_MODEL`) |
| `requirements.txt` | Python dependencies |

## Setup

1. Install dependencies:
   ```powershell
   pip install -r requirements.txt
   ```
2. Add your Gemini API key to `.env`:
   ```env
   GEMINI_API_KEY=your_actual_api_key
   GEMINI_MODEL=gemini-helium
   ```
3. Run standalone for testing:
   ```powershell
   uvicorn ai_routes:app --reload
   ```
   Open `http://127.0.0.1:8000/docs` to test all endpoints interactively.

## Backend Integration

Mount the router inside the main DevBrief FastAPI application:

```python
from fastapi import FastAPI
from ai_routes import router as ai_router

app = FastAPI()
app.include_router(ai_router)
```

## API Endpoints

- `POST /ai/analyze` – Extract structured requirements, gaps (`confirmed`, `missing`, `ambiguous`, `conflicting`), questions, and pending feature suggestions.
- `POST /ai/questions` – Generate clarification questions tailored to unresolved gaps without repeating answered questions.
- `POST /ai/suggestions` – Suggest relevant features (all initialized as `status: "pending"`).
- `POST /ai/reanalyze` – Update requirements with client answers and accept/reject feature decisions. Only **accepted** features are added to `confirmed_requirements`.

## Sample Request (`POST /ai/analyze`)

```json
{
  "client_message": "I need a modern website for my restaurant where customers can view the menu and book tables. It should be a simple static site, and customers should also track live food delivery orders and pay online."
}
```
