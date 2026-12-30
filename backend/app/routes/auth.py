"""Auth routes: register, login, profile, forgot-password, reset-password."""

from datetime import datetime, timedelta, timezone
import logging

from pydantic import BaseModel, Field
from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.models import User
from app.schemas.unified import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    ResetPasswordRequest,
    UserOut,
)
from app.utils.config import Settings, get_settings
from app.utils.exceptions import (
    BadRequestError,
    ConflictError,
    ServiceUnavailableError,
    UnauthorizedError,
)
from app.utils.security import (
    create_access_token,
    generate_reset_token,
    get_current_user,
    hash_password,
    hash_reset_token,
    verify_password,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _as_utc(dt: datetime) -> datetime:
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthResponse:
    existing = db.execute(select(User).where(User.email == payload.email)).scalar_one_or_none()
    if existing is not None:
        raise ConflictError("An account with this email already exists.", code="EMAIL_EXISTS")

    user = User(
        name=payload.name,
        email=payload.email,
        password_hash=hash_password(payload.password),
        role="developer",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token, expires_in = create_access_token(
        user_id=user.id, email=user.email, role=user.role, settings=settings
    )
    return AuthResponse(
        access_token=token, expires_in=expires_in, user=UserOut.model_validate(user)
    )


@router.post("/login", response_model=AuthResponse)
def login(
    payload: LoginRequest,
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthResponse:
    user = db.execute(select(User).where(User.email == payload.email)).scalar_one_or_none()
    if user is None or not verify_password(payload.password, user.password_hash):
        raise UnauthorizedError("Invalid email or password.", code="INVALID_CREDENTIALS")

    token, expires_in = create_access_token(
        user_id=user.id, email=user.email, role=user.role, settings=settings
    )
    return AuthResponse(
        access_token=token, expires_in=expires_in, user=UserOut.model_validate(user)
    )


@router.get("/profile", response_model=UserOut)
def profile(current_user: User = Depends(get_current_user)) -> UserOut:
    return UserOut.model_validate(current_user)


class ProfileUpdateRequest(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(..., min_length=1, max_length=128)
    new_password: str = Field(..., min_length=8, max_length=128)


@router.put("/profile", response_model=UserOut)
def update_profile(
    payload: ProfileUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> UserOut:
    clean_name = payload.name.strip()
    if len(clean_name) < 2:
        raise BadRequestError("Name must be at least 2 characters.", code="INVALID_NAME")
    current_user.name = clean_name
    db.commit()
    db.refresh(current_user)
    return UserOut.model_validate(current_user)


@router.post("/change-password", response_model=MessageResponse)
def change_password(
    payload: ChangePasswordRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> MessageResponse:
    if not verify_password(payload.current_password, current_user.password_hash):
        raise UnauthorizedError("Current password is incorrect.", code="INVALID_CURRENT_PASSWORD")
    current_user.password_hash = hash_password(payload.new_password)
    db.commit()
    return MessageResponse(message="Password changed successfully.")


@router.delete("/account", status_code=status.HTTP_204_NO_CONTENT)
def delete_account(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> Response:
    db.delete(current_user)
    db.commit()
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(
    payload: ForgotPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    """Issue a SHA-256 hashed, time-limited reset token if the account exists.

    Always returns the same message to prevent email enumeration.
    Configure an SMTP/email provider to deliver the raw token in production.
    """
    user = db.execute(select(User).where(User.email == payload.email)).scalar_one_or_none()
    if user is not None:
        _raw_token, token_hash = generate_reset_token()
        user.reset_token_hash = token_hash
        user.reset_token_expires_at = datetime.now(timezone.utc) + timedelta(minutes=30)
        db.commit()
        logger.info("Password reset token generated for user_id=%s", user.id)

    return MessageResponse(
        message="If an account matches that email, a password reset link has been sent."
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    payload: ResetPasswordRequest,
    db: Session = Depends(get_db),
) -> MessageResponse:
    token_hash = hash_reset_token(payload.token)
    user = db.execute(
        select(User).where(User.reset_token_hash == token_hash)
    ).scalar_one_or_none()

    if user is None or user.reset_token_expires_at is None:
        raise BadRequestError("Invalid or expired password reset token.", code="INVALID_RESET_TOKEN")

    if _as_utc(user.reset_token_expires_at) < datetime.now(timezone.utc):
        user.reset_token_hash = None
        user.reset_token_expires_at = None
        db.commit()
        raise BadRequestError("Password reset token has expired.", code="RESET_TOKEN_EXPIRED")

    user.password_hash = hash_password(payload.new_password)
    user.reset_token_hash = None
    user.reset_token_expires_at = None
    db.commit()
    return MessageResponse(message="Password updated successfully. You can now log in.")


@router.get("/demo-info")
def judge_demo_info(settings: Settings = Depends(get_settings)) -> dict[str, object]:
    """Expose non-secret judge demo availability and identifier (NEVER returns password)."""
    email = settings.demo_judge_email.strip().lower()
    pw = settings.demo_judge_password.strip()
    enabled = bool(email and pw)
    return {
        "enabled": enabled,
        "email": email if enabled else None,
        "note": (
            "Demo account identifier only (not a real email inbox). Projects created here are isolated from other developers."
            if enabled
            else "Judge Demo Access is disabled until DEMO_JUDGE_EMAIL and DEMO_JUDGE_PASSWORD are set in environment variables."
        ),
    }


@router.post("/demo-login", response_model=AuthResponse)
def judge_demo_login(
    db: Session = Depends(get_db),
    settings: Settings = Depends(get_settings),
) -> AuthResponse:
    """Sign into the isolated env-configured judge demo developer account."""
    email = settings.demo_judge_email.strip().lower()
    pw = settings.demo_judge_password.strip()
    if not email or not pw:
        raise ServiceUnavailableError(
            message="Judge demo account is not configured. Set DEMO_JUDGE_EMAIL and DEMO_JUDGE_PASSWORD in backend environment variables.",
            code="DEMO_NOT_CONFIGURED",
        )

    user = db.execute(select(User).where(User.email == email)).scalar_one_or_none()
    if user is None:
        user = User(
            name="Judge Demo Reviewer",
            email=email,
            password_hash=hash_password(pw),
            role="developer",
        )
        db.add(user)
        db.commit()
        db.refresh(user)

    token, expires_in = create_access_token(
        user_id=user.id, email=user.email, role="developer", settings=settings
    )
    return AuthResponse(
        access_token=token, expires_in=expires_in, user=UserOut.model_validate(user)
    )
