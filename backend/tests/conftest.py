"""Shared pytest fixtures for DevBrief backend API tests."""

from collections.abc import Generator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session, sessionmaker

from app.database import build_engine, get_db, init_db
from app.main import create_app


@pytest.fixture(autouse=True)
def isolate_from_live_db(monkeypatch: pytest.MonkeyPatch) -> None:
    """Keep tests isolated from any live MySQL/PostgreSQL URL in backend/.env."""
    monkeypatch.setattr("app.main.init_db", lambda: None)
    monkeypatch.setattr("app.main.check_db_connection", lambda: (True, "ok"))


@pytest.fixture()
def test_db_session(tmp_path: Path) -> Generator[Session, None, None]:
    """Isolated temporary SQLite session per test."""
    db_file = tmp_path / "api_test.db"
    test_engine = build_engine(f"sqlite:///{db_file}")
    init_db(test_engine)
    TestingSession = sessionmaker(
        bind=test_engine, autoflush=False, autocommit=False, expire_on_commit=False
    )
    session = TestingSession()
    try:
        yield session
    finally:
        session.close()
        test_engine.dispose()


@pytest.fixture()
def api_client(test_db_session: Session) -> Generator[TestClient, None, None]:
    """FastAPI TestClient wired to the isolated temporary SQLite database."""
    test_app = create_app()

    def override_get_db() -> Generator[Session, None, None]:
        yield test_db_session

    test_app.dependency_overrides[get_db] = override_get_db
    with TestClient(test_app) as client:
        yield client
    test_app.dependency_overrides.clear()
