"""SQLAlchemy engine, session factory, Base class, and DB initialization.

Uses DATABASE_URL from environment settings:
- Local development: SQLite
- Shared environments (after confirming with Bindu): PostgreSQL or MySQL
"""

from collections.abc import Generator
import logging
from typing import Any

from sqlalchemy import Engine, create_engine, event, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.utils.config import get_settings, normalize_database_url

logger = logging.getLogger(__name__)


class Base(DeclarativeBase):
    """Shared SQLAlchemy declarative base for all DevBrief ORM models."""


def _enable_sqlite_foreign_keys(dbapi_connection: Any, _connection_record: Any) -> None:
    """Enforce foreign-key constraints in SQLite to match PostgreSQL/MySQL."""
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


def build_engine(database_url: str) -> Engine:
    """Create a portable SQLAlchemy engine for SQLite, PostgreSQL, or MySQL."""
    normalized_url = normalize_database_url(database_url)
    is_sqlite = normalized_url.lower().startswith("sqlite")
    kwargs: dict[str, Any] = {"future": True}

    if is_sqlite:
        kwargs["connect_args"] = {"check_same_thread": False}
    else:
        kwargs["pool_pre_ping"] = True
        kwargs["pool_recycle"] = 1800

    eng = create_engine(normalized_url, **kwargs)
    if is_sqlite:
        event.listen(eng, "connect", _enable_sqlite_foreign_keys)
    return eng


engine = build_engine(get_settings().database_url)
SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
    expire_on_commit=False,
)


def init_db(target_engine: Engine | None = None) -> None:
    """Create all registered ORM tables if they do not exist."""
    # Import models so SQLAlchemy registers every table on Base.metadata.
    import app.models  # noqa: F401

    Base.metadata.create_all(bind=target_engine or engine)


def check_db_connection(target_engine: Engine | None = None) -> tuple[bool, str]:
    """Verify database connectivity without exposing credentials."""
    eng = target_engine or engine
    try:
        with eng.connect() as conn:
            conn.execute(text("SELECT 1"))
        return True, "ok"
    except Exception as exc:
        logger.warning("Database connection check failed: %s", exc.__class__.__name__)
        return False, exc.__class__.__name__


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency yielding a database session per request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
