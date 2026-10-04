"""Pydantic schemas for authentication requests, responses, and token payloads."""

from datetime import datetime
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field


class UserRegisterRequest(BaseModel):
    """Payload for user account registration."""
    email: str = Field(..., description="Valid email address", json_schema_extra={"example": "user@example.com"})
    password: str = Field(..., description="Plaintext password meeting minimum complexity rules", json_schema_extra={"example": "StrongPassword123!"})


class UserLoginRequest(BaseModel):
    """Payload for user authentication login."""
    email: str = Field(..., description="Registered email address", json_schema_extra={"example": "user@example.com"})
    password: str = Field(..., description="Account password", json_schema_extra={"example": "StrongPassword123!"})


class UserResponse(BaseModel):
    """Public user profile response representation (never includes password or password_hash)."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    email: str
    role: str
    is_active: bool
    created_at: datetime


class AuthResponse(BaseModel):
    """Authentication success payload containing user info and optional bearer token."""
    user: UserResponse
    access_token: Optional[str] = None
    token_type: str = "bearer"
    message: str = "Successfully authenticated."
