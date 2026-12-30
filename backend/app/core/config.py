"""Application Configuration Settings for StegoVault."""

import os
from pathlib import Path
from typing import List

from dotenv import load_dotenv
from pydantic import BaseModel

# Load backend/.env if present without overriding explicit process environment variables.
_BACKEND_DIR = Path(__file__).resolve().parents[2]
_ENV_FILE = _BACKEND_DIR / ".env"
load_dotenv(dotenv_path=_ENV_FILE, override=False)

DEFAULT_DEV_AUTH_SECRET = (
    "stegovault-cybersecurity-secret-key-for-development-only-replace-in-production"
)


def _parse_bool(value: str, default: bool = False) -> bool:
    if value is None:
        return default
    return value.strip().lower() in ("true", "1", "yes", "on")


def _parse_csv(value: str) -> List[str]:
    return [item.strip().rstrip("/") for item in value.split(",") if item.strip()]


class Settings(BaseModel):
    PROJECT_NAME: str = "StegoVault API"
    VERSION: str = "1.1.0"
    API_PREFIX: str = "/api"

    # Environment Mode ("development" | "production" | "testing")
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development").strip().lower()

    # CORS Configuration (no wildcard '*' allowed with credentials in production)
    CORS_ORIGINS: List[str] = _parse_csv(
        os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173")
    )

    # Reverse Proxy Trust Settings (prevents X-Forwarded-For spoofing by default)
    TRUST_PROXY_HEADERS: bool = _parse_bool(os.getenv("TRUST_PROXY_HEADERS"), default=False)
    TRUSTED_PROXIES: List[str] = _parse_csv(os.getenv("TRUSTED_PROXIES", "127.0.0.1,::1"))

    # Rate Limiting
    RATE_LIMIT_LOGIN: str = os.getenv("RATE_LIMIT_LOGIN", "5/minute")
    RATE_LIMIT_REGISTER: str = os.getenv("RATE_LIMIT_REGISTER", "5/minute")
    RATE_LIMIT_ENCODE: str = os.getenv("RATE_LIMIT_ENCODE", "10/minute")
    RATE_LIMIT_DECODE: str = os.getenv("RATE_LIMIT_DECODE", "10/minute")
    RATE_LIMIT_ANALYZE: str = os.getenv("RATE_LIMIT_ANALYZE", "20/minute")

    # Concurrency & Memory Protection for Memory-Hard Scrypt Operations
    # With Scrypt v2 (N=2^17, r=8, p=1), each active derivation uses ~128 MiB RAM.
    MAX_CONCURRENT_CRYPTO_OPS: int = max(1, int(os.getenv("MAX_CONCURRENT_CRYPTO_OPS", "2")))
    CRYPTO_ACQUIRE_TIMEOUT_SECONDS: float = max(
        0.5, float(os.getenv("CRYPTO_ACQUIRE_TIMEOUT_SECONDS", "10.0"))
    )

    # File Upload & Safety Limits
    MAX_FILE_SIZE_BYTES: int = int(os.getenv("MAX_FILE_SIZE_BYTES", str(15 * 1024 * 1024)))  # 15 MB
    MAX_IMAGE_DIMENSION: int = int(os.getenv("MAX_IMAGE_DIMENSION", "4096"))  # 4096 px max width/height
    MAX_IMAGE_PIXELS: int = int(os.getenv("MAX_IMAGE_PIXELS", "25000000"))  # 25 Megapixels
    MAX_MESSAGE_BYTES: int = int(os.getenv("MAX_MESSAGE_BYTES", str(5 * 1024 * 1024)))  # 5 MB
    MIN_ENCODE_PASSPHRASE_LENGTH: int = int(os.getenv("MIN_ENCODE_PASSPHRASE_LENGTH", "12"))
    MIN_PASSWORD_LENGTH: int = 1  # Legacy decode minimum (must be non-empty)

    # Database Configuration
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite:///./stegovault.db",
    )

    # Authentication & Session Configuration
    AUTH_SECRET_KEY: str = os.getenv(
        "AUTH_SECRET_KEY",
        DEFAULT_DEV_AUTH_SECRET,
    )
    AUTH_ALGORITHM: str = "HS256"
    AUTH_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("AUTH_TOKEN_EXPIRE_MINUTES", "1440"))  # 24 hours
    COOKIE_NAME: str = "stegovault_session"
    COOKIE_SECURE: bool = _parse_bool(os.getenv("COOKIE_SECURE"), default=False)
    COOKIE_SAMESITE: str = os.getenv("COOKIE_SAMESITE", "lax").strip().lower()

    # Security Controls & API Docs Exposure
    CSRF_PROTECTION_ENABLED: bool = _parse_bool(
        os.getenv("CSRF_PROTECTION_ENABLED"), default=True
    )
    ENABLE_API_DOCS: bool = _parse_bool(
        os.getenv("ENABLE_API_DOCS"),
        default=(os.getenv("ENVIRONMENT", "development").strip().lower() != "production"),
    )

    # Supported Lossless Carrier Formats
    SUPPORTED_FORMATS: List[str] = ["PNG", "BMP"]

    def validate_runtime_security(self) -> None:
        """Fail fast on insecure runtime configuration, especially in production."""
        if self.COOKIE_SAMESITE not in ("lax", "strict", "none"):
            raise RuntimeError(
                f"Invalid COOKIE_SAMESITE='{self.COOKIE_SAMESITE}'. Must be 'lax', 'strict', or 'none'."
            )

        if self.COOKIE_SAMESITE == "none" and not self.COOKIE_SECURE:
            raise RuntimeError("COOKIE_SAMESITE='none' requires COOKIE_SECURE=true.")

        if self.ENVIRONMENT == "production":
            if (
                not self.AUTH_SECRET_KEY
                or self.AUTH_SECRET_KEY == DEFAULT_DEV_AUTH_SECRET
                or len(self.AUTH_SECRET_KEY) < 32
            ):
                raise RuntimeError(
                    "Insecure AUTH_SECRET_KEY in production. Set a cryptographically random "
                    "AUTH_SECRET_KEY of at least 32 characters."
                )

            if not self.CORS_ORIGINS or "*" in self.CORS_ORIGINS:
                raise RuntimeError(
                    "Invalid CORS_ORIGINS in production. Explicit origins are required and '*' is forbidden."
                )

            if not self.COOKIE_SECURE:
                raise RuntimeError(
                    "COOKIE_SECURE must be true when ENVIRONMENT=production."
                )


settings = Settings()
