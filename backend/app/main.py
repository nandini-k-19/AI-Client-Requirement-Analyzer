"""Unified FastAPI application entry point for DevBrief."""

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
import logging

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import check_db_connection, engine, init_db
from app.routes import auth, images, projects_api, screen1, screen2, screen3, sync, workspace
from app.utils.config import get_settings
from app.utils.exceptions import register_exception_handlers

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """Initialize unified database tables on server startup."""
    init_db()
    yield


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version="1.0.0",
        description=(
            "DevBrief — AI-Powered Three-Screen Website Development Platform. "
            "Full REST API covering Auth, Projects, Gemini AI Analysis, "
            "Feature Recommendations, Brief Generation & PDF Export, and Demo Approval."
        ),
        debug=settings.app_debug,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    register_exception_handlers(app)
    app.include_router(auth.router)
    app.include_router(images.router)
    app.include_router(projects_api.router)
    app.include_router(screen1.router)
    app.include_router(screen2.router)
    app.include_router(screen3.router)
    app.include_router(sync.router)
    app.include_router(workspace.router)

    @app.get("/health", tags=["System"], summary="API, DB, and AI configuration status")
    def health() -> dict[str, object]:
        db_ok, db_detail = check_db_connection()
        return {
            "status": "ok" if db_ok else "degraded",
            "service": settings.app_name,
            "database": {
                "dialect": engine.dialect.name,
                "connected": db_ok,
                "status": db_detail,
            },
            "ai_configured": bool(settings.gemini_api_key.strip()),
            "ai_model": settings.gemini_model,
            "video_generation_configured": bool(settings.video_api_key.strip()),
            "judge_demo_configured": bool(
                settings.demo_judge_email.strip() and settings.demo_judge_password.strip()
            ),
        }

    return app


app = create_app()
