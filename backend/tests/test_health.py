"""Tests for config, health check, CORS, and unified JSON error handling."""

from fastapi import FastAPI
from fastapi.testclient import TestClient
from pydantic import BaseModel
import pytest

from app.main import create_app
from app.utils.config import Settings, get_settings, normalize_database_url
from app.utils.exceptions import (
    BadGatewayError,
    GatewayTimeoutError,
    ServiceUnavailableError,
    register_exception_handlers,
)


def _make_health_client(monkeypatch: pytest.MonkeyPatch) -> TestClient:
    monkeypatch.setattr("app.main.init_db", lambda: None)
    monkeypatch.setattr("app.main.check_db_connection", lambda: (True, "ok"))
    return TestClient(create_app())


def test_health_check_returns_ok(monkeypatch: pytest.MonkeyPatch) -> None:
    with _make_health_client(monkeypatch) as tc:
        response = tc.get("/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "service" in data
    assert data["database"]["connected"] is True
    assert "ai_configured" in data
    assert "ai_model" in data


def test_health_reports_degraded_when_db_down(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr("app.main.init_db", lambda: None)
    monkeypatch.setattr("app.main.check_db_connection", lambda: (False, "OperationalError"))
    with TestClient(create_app()) as tc:
        data = tc.get("/health").json()
    assert data["status"] == "degraded"
    assert data["database"]["connected"] is False


def test_unknown_route_uses_standard_error_envelope(monkeypatch: pytest.MonkeyPatch) -> None:
    with _make_health_client(monkeypatch) as tc:
        response = tc.get("/does-not-exist")
    assert response.status_code == 404
    body = response.json()
    assert body["error"]["code"] == "HTTP_404"
    assert "message" in body["error"]
    assert body["error"]["details"] is None


def test_cors_allows_configured_origin_from_env(monkeypatch: pytest.MonkeyPatch) -> None:
    with _make_health_client(monkeypatch) as tc:
        response = tc.options(
            "/health",
            headers={
                "Origin": "http://localhost:5173",
                "Access-Control-Request-Method": "GET",
            },
        )
    assert response.status_code == 200
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"


def test_cors_blocks_unconfigured_origin(monkeypatch: pytest.MonkeyPatch) -> None:
    with _make_health_client(monkeypatch) as tc:
        response = tc.options(
            "/health",
            headers={
                "Origin": "https://evil.example.com",
                "Access-Control-Request-Method": "GET",
            },
        )
    assert response.headers.get("access-control-allow-origin") is None


def test_settings_parses_cors_origins_list() -> None:
    cfg = Settings(
        cors_origins=" https://a.com/ , https://b.com , ",
        frontend_url="https://devbrief.vercel.app/",
    )
    assert cfg.cors_origins_list == [
        "https://a.com",
        "https://b.com",
        "https://devbrief.vercel.app",
    ]


def test_normalize_database_url_for_railway_mysql() -> None:
    assert (
        normalize_database_url("mysql://root:pass@proxy.rlwy.net:12345/railway")
        == "mysql+pymysql://root:pass@proxy.rlwy.net:12345/railway?charset=utf8mb4"
    )
    assert (
        normalize_database_url("mysql+pymysql://root:pass@host/db?charset=utf8mb4")
        == "mysql+pymysql://root:pass@host/db?charset=utf8mb4"
    )
    assert normalize_database_url("sqlite:///:memory:") == "sqlite:///:memory:"


def test_app_error_and_validation_and_unexpected_handlers() -> None:
    temp_app = FastAPI()
    register_exception_handlers(temp_app)

    class SampleBody(BaseModel):
        count: int

    @temp_app.post("/validate")
    def validate_route(body: SampleBody) -> dict[str, int]:
        return {"count": body.count}

    @temp_app.get("/ai-502")
    def ai_502() -> None:
        raise BadGatewayError("Malformed AI response.")

    @temp_app.get("/ai-503")
    def ai_503() -> None:
        raise ServiceUnavailableError("AI key not set.")

    @temp_app.get("/ai-504")
    def ai_504() -> None:
        raise GatewayTimeoutError("AI timed out.")

    @temp_app.get("/boom")
    def boom() -> None:
        raise RuntimeError("sensitive internal detail")

    temp_client = TestClient(temp_app, raise_server_exceptions=False)

    r_val = temp_client.post("/validate", json={"count": "not-a-number"})
    assert r_val.status_code == 422
    assert r_val.json()["error"]["code"] == "VALIDATION_ERROR"
    assert r_val.json()["error"]["details"][0]["field"] == "body.count"

    assert temp_client.get("/ai-502").status_code == 502
    assert temp_client.get("/ai-503").status_code == 503
    assert temp_client.get("/ai-504").status_code == 504

    r_boom = temp_client.get("/boom")
    assert r_boom.status_code == 500
    assert r_boom.json()["error"]["code"] == "INTERNAL_SERVER_ERROR"
    assert "sensitive internal detail" not in r_boom.text


def test_get_settings_cache_can_be_cleared(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("APP_NAME", "DevBrief Test API")
    get_settings.cache_clear()
    try:
        with _make_health_client(monkeypatch) as tc:
            assert tc.get("/health").json()["service"] == "DevBrief Test API"
    finally:
        monkeypatch.delenv("APP_NAME", raising=False)
        get_settings.cache_clear()
