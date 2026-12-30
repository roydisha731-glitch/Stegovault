"""Security utilities for password hashing, token management, and authentication validation."""

import re
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional, Tuple
import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from app.core.config import settings

# Initialize Argon2id password hasher with RFC 9106 recommended parameters
# memory_cost=65536 KiB (64 MB), time_cost=3 iterations, parallelism=4 threads
_password_hasher = PasswordHasher(
    time_cost=3,
    memory_cost=65536,
    parallelism=4,
    hash_len=32,
    salt_len=16,
)

# Precomputed RFC 9106 Argon2id dummy hash (matching _password_hasher parameters)
# used to equalize login response timing when a queried account does not exist.
DUMMY_PASSWORD_HASH = (
    "$argon2id$v=19$m=65536,t=3,p=4$u24TzqfIHru+BWUVNvJZXA$vj6r5sFyF2rO9bCnY6xT5JC2/6jyca0hpEI/R5A+myw"
)

# Email regex validation pattern
EMAIL_REGEX = re.compile(r"^[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+$")


def hash_password(password: str) -> str:
    """Hash plaintext password using Argon2id."""
    if not password:
        raise ValueError("Password cannot be empty.")
    return _password_hasher.hash(password)


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify plaintext password against an Argon2id hash.
    
    Returns True if valid, False otherwise. Never throws on invalid credentials.
    """
    if not plain_password or not hashed_password:
        return False
    try:
        return _password_hasher.verify(hashed_password, plain_password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False
    except Exception:
        return False


def verify_dummy_password(plain_password: str) -> None:
    """Perform a full Argon2id verification against a dummy hash to prevent
    account-enumeration timing side-channels on unknown or inactive emails.
    """
    verify_password(plain_password or "dummy-timing-pad", DUMMY_PASSWORD_HASH)


def normalize_email(email: str) -> str:
    """Clean and normalize email address to lowercase."""
    if not email:
        return ""
    return email.strip().lower()


def validate_password_strength(password: str) -> Tuple[bool, Optional[str]]:
    """Validate password against complexity rules:
    - Minimum 8 characters
    - Maximum 128 characters
    - At least one letter
    - At least one digit or special character
    """
    if not password or len(password) < 8:
        return False, "Password must be at least 8 characters long."
    if len(password) > 128:
        return False, "Password must not exceed 128 characters."
    if not re.search(r"[A-Za-z]", password):
        return False, "Password must contain at least one letter."
    if not re.search(r"[0-9!@#$%^&*()_+\-=\[\]{};':\",.<>/?\\|`~]", password):
        return False, "Password must contain at least one number or special symbol."
    return True, None


def create_access_token(
    subject: str,
    claims: Optional[Dict[str, Any]] = None,
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Create a signed JWT access token for authentication."""
    now = datetime.now(timezone.utc)
    if expires_delta:
        expire = now + expires_delta
    else:
        expire = now + timedelta(minutes=settings.AUTH_TOKEN_EXPIRE_MINUTES)

    to_encode: Dict[str, Any] = {
        "sub": subject,
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    if claims:
        to_encode.update(claims)

    encoded_jwt = jwt.encode(
        to_encode,
        settings.AUTH_SECRET_KEY,
        algorithm=settings.AUTH_ALGORITHM,
    )
    return encoded_jwt


def decode_access_token(token: str) -> Optional[Dict[str, Any]]:
    """Decode and verify a signed JWT access token.
    
    Returns the payload dictionary or None if invalid or expired.
    """
    try:
        payload = jwt.decode(
            token,
            settings.AUTH_SECRET_KEY,
            algorithms=[settings.AUTH_ALGORITHM],
            options={"require": ["exp", "sub"]},
        )
        return payload
    except jwt.PyJWTError:
        return None
