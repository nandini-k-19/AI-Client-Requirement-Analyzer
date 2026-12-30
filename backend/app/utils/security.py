"""Password hashing (bcrypt), JWT token management, and auth/ownership dependencies."""

from datetime import datetime, timedelta, timezone
import hashlib
import secrets
from typing import Any

import bcrypt
from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import Project, User
from app.utils.config import Settings, get_settings
from app.utils.exceptions import ForbiddenError, NotFoundError, UnauthorizedError

bearer_scheme = HTTPBearer(auto_error=False)


def hash_password(plain_password: str) -> str:
    salt = bcrypt.gensalt(rounds=12)
    return bcrypt.hashpw(plain_password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain_password: str, password_hash: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), password_hash.encode("utf-8"))
    except (ValueError, TypeError):
        return False


def generate_reset_token() -> tuple[str, str]:
    """Return (raw_token, sha256_hash_for_db_storage)."""
    raw = secrets.token_urlsafe(32)
    return raw, hash_reset_token(raw)


def hash_reset_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def create_access_token(
    *, user_id: int, email: str, role: str, settings: Settings | None = None
) -> tuple[str, int]:
    cfg = settings or get_settings()
    expires_seconds = cfg.jwt_access_token_expire_minutes * 60
    now = datetime.now(timezone.utc)
    payload: dict[str, Any] = {
        "sub": str(user_id),
        "email": email,
        "role": role,
        "iat": now,
        "exp": now + timedelta(seconds=expires_seconds),
        "type": "access",
    }
    token = jwt.encode(payload, cfg.jwt_secret_key, algorithm=cfg.jwt_algorithm)
    return token, expires_seconds


def decode_access_token(token: str, settings: Settings | None = None) -> dict[str, Any]:
    cfg = settings or get_settings()
    try:
        payload = jwt.decode(token, cfg.jwt_secret_key, algorithms=[cfg.jwt_algorithm])
    except jwt.ExpiredSignatureError as exc:
        raise UnauthorizedError("Token has expired. Please log in again.", code="TOKEN_EXPIRED") from exc
    except jwt.InvalidTokenError as exc:
        raise UnauthorizedError("Invalid authentication token.", code="INVALID_TOKEN") from exc

    if payload.get("type") != "access" or not payload.get("sub"):
        raise UnauthorizedError("Invalid authentication token.", code="INVALID_TOKEN")
    return payload


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> User:
    if credentials is None or credentials.scheme.lower() != "bearer":
        raise UnauthorizedError("Authentication required. Provide a Bearer token.")
    payload = decode_access_token(credentials.credentials, settings=settings)
    try:
        user_id = int(payload["sub"])
    except (ValueError, TypeError) as exc:
        raise UnauthorizedError("Invalid authentication token.", code="INVALID_TOKEN") from exc

    user = db.get(User, user_id)
    if user is None:
        raise UnauthorizedError("User account not found.", code="USER_NOT_FOUND")
    return user


def get_project_with_read_access(db: Session, project_id: int, user: User) -> Project:
    """Enforce ownership for clients; read-only approved brief access for developers."""
    project = db.get(Project, project_id)
    if project is None:
        raise NotFoundError(f"Project {project_id} was not found.", code="PROJECT_NOT_FOUND")

    if user.role == "client":
        if project.owner_id != user.id:
            raise ForbiddenError("You do not have permission to access this project.")
        return project

    # Developer role: read-only access strictly to approved projects.
    if not project.is_approved:
        raise ForbiddenError("Developers can only view approved project briefs.")
    return project


def get_project_with_write_access(db: Session, project_id: int, user: User) -> Project:
    """Only the owning client may mutate a project."""
    project = db.get(Project, project_id)
    if project is None:
        raise NotFoundError(f"Project {project_id} was not found.", code="PROJECT_NOT_FOUND")

    if user.role != "client" or project.owner_id != user.id:
        raise ForbiddenError("Only the project owner (client) can modify this project.")
    return project
