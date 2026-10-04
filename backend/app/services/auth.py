"""Authentication service layer for user registration and credential verification."""

from typing import Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import (
    EMAIL_REGEX,
    hash_password,
    normalize_email,
    validate_password_strength,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import UserRegisterRequest


class AuthService:
    """Service handling user registration, credential verification, and account lookups."""

    @staticmethod
    def register_user(db: Session, req: UserRegisterRequest) -> User:
        """Register a new user account with Argon2id password hashing.
        
        Performs email normalization, regex validation, password complexity validation,
        and duplicate email checks.
        """
        clean_email = normalize_email(req.email)
        if not clean_email or not EMAIL_REGEX.match(clean_email):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid email address format.",
            )

        is_valid_pw, pw_error = validate_password_strength(req.password)
        if not is_valid_pw:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=pw_error or "Password does not meet security requirements.",
            )

        # Check for existing email (case-insensitive)
        existing_user = db.query(User).filter(User.email == clean_email).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email address already exists.",
            )

        # Hash plaintext password using Argon2id
        pw_hash = hash_password(req.password)

        new_user = User(
            email=clean_email,
            password_hash=pw_hash,
            role="user",
            is_active=True,
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return new_user

    @staticmethod
    def authenticate_user(db: Session, email: str, password: str) -> User:
        """Authenticate user credentials.
        
        Returns User if valid. Raises generic 401 Unauthorized if invalid.
        Prevents account enumeration by returning identical generic error messages.
        """
        clean_email = normalize_email(email)
        if not clean_email or not password:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        user = db.query(User).filter(User.email == clean_email).first()
        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        # Verify Argon2id password hash
        if not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        return user

    @staticmethod
    def get_user_by_id(db: Session, user_id: str) -> Optional[User]:
        """Fetch user by primary key ID."""
        if not user_id:
            return None
        return db.query(User).filter(User.id == user_id, User.is_active == True).first()
