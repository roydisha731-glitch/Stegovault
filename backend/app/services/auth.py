"""Authentication service layer for user registration and credential verification."""

from typing import Optional

from fastapi import HTTPException, status
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.core.security import (
    EMAIL_REGEX,
    hash_password,
    normalize_email,
    validate_password_strength,
    verify_dummy_password,
    verify_password,
)
from app.models.user import User
from app.schemas.auth import UserRegisterRequest


class AuthService:
    """Service handling user registration, credential verification, and account lookups."""

    @staticmethod
    def _validate_registration(db: Session, req: UserRegisterRequest) -> str:
        """Validate email, password strength, and duplicate account presence."""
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

        existing_user = db.query(User).filter(User.email == clean_email).first()
        if existing_user:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email address already exists.",
            )
        return clean_email

    @staticmethod
    def _persist_new_user(db: Session, clean_email: str, pw_hash: str) -> User:
        """Insert a new user safely, converting unique-constraint races into HTTP 409."""
        new_user = User(
            email=clean_email,
            password_hash=pw_hash,
            role="user",
            is_active=True,
        )
        db.add(new_user)
        try:
            db.commit()
        except IntegrityError as err:
            db.rollback()
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="An account with this email address already exists.",
            ) from err
        db.refresh(new_user)
        return new_user

    @classmethod
    def register_user(cls, db: Session, req: UserRegisterRequest) -> User:
        """Register a new user account synchronously with Argon2id password hashing."""
        clean_email = cls._validate_registration(db, req)
        pw_hash = hash_password(req.password)
        return cls._persist_new_user(db, clean_email, pw_hash)

    @classmethod
    async def async_register_user(cls, db: Session, req: UserRegisterRequest) -> User:
        """Register a new user while offloading CPU/memory-heavy Argon2id to a worker thread."""
        clean_email = cls._validate_registration(db, req)
        pw_hash = await run_in_threadpool(hash_password, req.password)
        return cls._persist_new_user(db, clean_email, pw_hash)

    @staticmethod
    def authenticate_user(db: Session, email: str, password: str) -> User:
        """Authenticate user credentials synchronously with constant-time timing mitigation."""
        clean_email = normalize_email(email)
        if not clean_email or not password:
            verify_dummy_password(password)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        user = db.query(User).filter(User.email == clean_email).first()
        if not user or not user.is_active:
            verify_dummy_password(password)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        if not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        return user

    @staticmethod
    async def async_authenticate_user(db: Session, email: str, password: str) -> User:
        """Authenticate credentials while offloading Argon2id verification to a worker thread
        and equalizing response timing for nonexistent or inactive emails.
        """
        clean_email = normalize_email(email)
        if not clean_email or not password:
            await run_in_threadpool(verify_dummy_password, password)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        user = db.query(User).filter(User.email == clean_email).first()
        if not user or not user.is_active:
            await run_in_threadpool(verify_dummy_password, password)
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password.",
            )

        valid = await run_in_threadpool(verify_password, password, user.password_hash)
        if not valid:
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
