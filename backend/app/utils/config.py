"""Unified DevBrief backend configuration loaded strictly from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
ENV_FILE_PATH = BACKEND_DIR / ".env"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=ENV_FILE_PATH,
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    app_name: str = Field(default="DevBrief API")
    app_env: Literal["development", "staging", "production", "test"] = Field(
        default="development"
    )
    app_debug: bool = Field(default=False)

    cors_origins: str = Field(
        default="http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
    )

    # Shared single database (MySQL 8.0 in dev/prod, SQLite in automated tests).
    database_url: str = Field(
        default="mysql+pymysql://root:CHANGE_ME@127.0.0.1:3306/devbrief_db?charset=utf8mb4"
    )

    # JWT Authentication
    jwt_secret_key: str = Field(
        default="CHANGE_ME_TO_A_STRONG_RANDOM_SECRET_KEY_AT_LEAST_32_CHARS"
    )
    jwt_algorithm: str = Field(default="HS256")
    jwt_access_token_expire_minutes: int = Field(default=1440, ge=5, le=10080)

    # Real Google Gemini AI configuration (never fakes responses when blank)
    gemini_api_key: str = Field(default="")
    gemini_model: str = Field(default="gemini-flash-lite-latest")
    ai_timeout_seconds: float = Field(default=30.0, gt=0, le=120)
    ai_max_retries: int = Field(default=2, ge=0, le=5)

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
