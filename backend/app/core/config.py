"""Application Configuration Settings for StegoVault."""

import os
from typing import List
from pydantic import BaseModel


class Settings(BaseModel):
    PROJECT_NAME: str = "StegoVault API"
    VERSION: str = "1.0.0"
    API_PREFIX: str = "/api"

    # CORS Configuration
    CORS_ORIGINS: List[str] = (
        os.getenv("CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173").split(",")
    )

    # Rate Limiting
    RATE_LIMIT_LOGIN: str = os.getenv("RATE_LIMIT_LOGIN", "5/minute")
    RATE_LIMIT_REGISTER: str = os.getenv("RATE_LIMIT_REGISTER", "5/minute")
    RATE_LIMIT_ENCODE: str = os.getenv("RATE_LIMIT_ENCODE", "10/minute")
    RATE_LIMIT_DECODE: str = os.getenv("RATE_LIMIT_DECODE", "10/minute")
    RATE_LIMIT_ANALYZE: str = os.getenv("RATE_LIMIT_ANALYZE", "20/minute")

    # File Upload & Safety Limits
    MAX_FILE_SIZE_BYTES: int = int(os.getenv("MAX_FILE_SIZE_BYTES", str(15 * 1024 * 1024)))  # 15 MB
    MAX_IMAGE_DIMENSION: int = int(os.getenv("MAX_IMAGE_DIMENSION", "4096"))  # 4096 px max width/height
    MAX_IMAGE_PIXELS: int = int(os.getenv("MAX_IMAGE_PIXELS", "25000000"))  # 25 Megapixels (decompression bomb protection)
    MAX_MESSAGE_BYTES: int = int(os.getenv("MAX_MESSAGE_BYTES", str(5 * 1024 * 1024)))  # 5 MB maximum message length
    MIN_PASSWORD_LENGTH: int = 1  # Passwords must be non-empty

    # Database Configuration
    DATABASE_URL: str = os.getenv(
        "DATABASE_URL",
        "sqlite:///./stegovault.db",
    )

    # Authentication & Session Configuration
    AUTH_SECRET_KEY: str = os.getenv(
        "AUTH_SECRET_KEY",
        "stegovault-cybersecurity-secret-key-for-development-only-replace-in-production",
    )
    AUTH_ALGORITHM: str = "HS256"
    AUTH_TOKEN_EXPIRE_MINUTES: int = int(os.getenv("AUTH_TOKEN_EXPIRE_MINUTES", "1440"))  # 24 hours
    COOKIE_NAME: str = "stegovault_session"
    COOKIE_SECURE: bool = os.getenv("COOKIE_SECURE", "false").lower() in ("true", "1", "yes")
    COOKIE_SAMESITE: str = os.getenv("COOKIE_SAMESITE", "lax")
    ENVIRONMENT: str = os.getenv("ENVIRONMENT", "development")

    # Supported Lossless Carrier Formats
    SUPPORTED_FORMATS: List[str] = ["PNG", "BMP"]


settings = Settings()
