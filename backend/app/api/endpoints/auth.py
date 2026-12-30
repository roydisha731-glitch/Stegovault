"""Authentication REST API Endpoints.

Designated endpoints for user registration, authentication login, logout,
and current user profile retrieval.
"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_active_user, get_optional_current_user
from app.core.config import settings
from app.core.database import get_db
from app.core.rate_limit import limiter
from app.core.security import create_access_token, normalize_email
from app.models.user import User
from app.schemas.auth import (
    AuthResponse,
    UserLoginRequest,
    UserRegisterRequest,
    UserResponse,
)
from app.services.audit import AuditService
from app.services.auth import AuthService

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_auth_cookie(response: Response, token: str) -> None:
    """Helper to attach a secure HttpOnly session cookie to HTTP responses."""
    response.set_cookie(
        key=settings.COOKIE_NAME,
        value=token,
        httponly=True,
        max_age=settings.AUTH_TOKEN_EXPIRE_MINUTES * 60,
        expires=settings.AUTH_TOKEN_EXPIRE_MINUTES * 60,
        samesite=settings.COOKIE_SAMESITE,
        secure=settings.COOKIE_SECURE,
        path="/",
    )


@router.post(
    "/register",
    response_model=AuthResponse,
    status_code=status.HTTP_201_CREATED,
    summary="User Account Registration",
)
@limiter.limit(settings.RATE_LIMIT_REGISTER)
async def register(
    req: UserRegisterRequest,
    response: Response,
    request: Request,
    db: Session = Depends(get_db),
):
    """Register a new user account with Argon2id password hashing."""
    user = await AuthService.async_register_user(db, req)
    token = create_access_token(subject=user.id, claims={"email": user.email, "role": user.role})
    _set_auth_cookie(response, token)

    AuditService.log_action(db, user.id, "REGISTER", "SUCCESS", request=request)

    return AuthResponse(
        user=UserResponse.model_validate(user),
        access_token=token,
        message="Account registered successfully.",
    )


@router.post(
    "/login",
    response_model=AuthResponse,
    summary="User Login Authentication",
)
@limiter.limit(settings.RATE_LIMIT_LOGIN)
async def login(
    req: UserLoginRequest,
    response: Response,
    request: Request,
    db: Session = Depends(get_db),
):
    """Authenticate user credentials and issue an authenticated session cookie.

    Rejects invalid credentials with generic 401 Unauthorized.
    """
    try:
        user = await AuthService.async_authenticate_user(db, req.email, req.password)
        token = create_access_token(subject=user.id, claims={"email": user.email, "role": user.role})
        _set_auth_cookie(response, token)

        AuditService.log_action(db, user.id, "LOGIN", "SUCCESS", request=request)

        return AuthResponse(
            user=UserResponse.model_validate(user),
            access_token=token,
            message="Login successful.",
        )
    except HTTPException:
        clean_email = normalize_email(req.email)
        if clean_email:
            user = db.query(User).filter(User.email == clean_email).first()
            if user:
                AuditService.log_action(
                    db,
                    user.id,
                    "LOGIN",
                    "FAILURE",
                    request=request,
                    details={"reason": "AUTHENTICATION_FAILURE"},
                )
        raise


@router.post(
    "/logout",
    summary="User Session Logout",
)
async def logout(
    response: Response,
    request: Request,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user),
):
    """Invalidate and delete the authenticated session cookie.

    Always clears the session cookie even if the stored token is expired or invalid.
    """
    response.delete_cookie(
        key=settings.COOKIE_NAME,
        path="/",
        samesite=settings.COOKIE_SAMESITE,
        secure=settings.COOKIE_SECURE,
        httponly=True,
    )

    if current_user is not None:
        AuditService.log_action(db, current_user.id, "LOGOUT", "SUCCESS", request=request)

    return {"message": "Successfully logged out."}


@router.get(
    "/me",
    response_model=UserResponse,
    summary="Current User Profile",
)
async def get_me(current_user: User = Depends(get_current_active_user)):
    """Retrieve safe profile information for the currently authenticated user."""
    return UserResponse.model_validate(current_user)
