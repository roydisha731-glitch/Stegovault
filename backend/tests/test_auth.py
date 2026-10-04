"""Comprehensive test suite for StegoVault Authentication and Authorization API endpoints."""

import io
import sys
from pathlib import Path
import pytest
from fastapi.testclient import TestClient
from PIL import Image

# Ensure backend directory is in python path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.core.database import Base, engine, get_db, SessionLocal
from app.main import app
from app.models.user import User

client = TestClient(app)


@pytest.fixture(autouse=True)
def setup_test_db():
    """Ensure clean database schema for each test session."""
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


def _create_test_png() -> bytes:
    """Helper to generate an in-memory PNG image."""
    img = Image.new("RGB", (50, 50), color=(10, 20, 30))
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    return buffer.getvalue()


# 1. Successful Registration
def test_register_success():
    """Test successful user registration."""
    payload = {
        "email": "testuser@example.com",
        "password": "StrongPassword123!",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 201
    data = response.json()
    assert "user" in data
    assert data["user"]["email"] == "testuser@example.com"
    assert data["user"]["role"] == "user"
    assert data["user"]["is_active"] is True
    assert "password" not in data["user"]
    assert "password_hash" not in data["user"]

    # Verify session cookie was attached
    assert "stegovault_session" in response.cookies


# 2. Duplicate Email Registration
def test_register_duplicate_email():
    """Test registration with existing email returns conflict."""
    payload = {
        "email": "duplicate@example.com",
        "password": "StrongPassword123!",
    }
    res1 = client.post("/api/auth/register", json=payload)
    assert res1.status_code == 201

    res2 = client.post("/api/auth/register", json=payload)
    assert res2.status_code == 409
    assert "already exists" in res2.json()["detail"].lower()


# 3. Invalid Email Format
def test_register_invalid_email():
    """Test registration with invalid email format returns 400."""
    payload = {
        "email": "not-an-email",
        "password": "StrongPassword123!",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 400
    assert "invalid email" in response.json()["detail"].lower()


# 4. Weak Password Registration
def test_register_weak_password():
    """Test registration with weak password returns 400."""
    payload = {
        "email": "user@example.com",
        "password": "123",
    }
    response = client.post("/api/auth/register", json=payload)
    assert response.status_code == 400
    assert "at least 8 characters" in response.json()["detail"].lower()


# 5. Successful Login
def test_login_success():
    """Test successful login returns access token and cookie."""
    reg_payload = {
        "email": "loginuser@example.com",
        "password": "StrongPassword123!",
    }
    client.post("/api/auth/register", json=reg_payload)

    login_payload = {
        "email": "LOGINUSER@example.com",  # Test case-insensitivity
        "password": "StrongPassword123!",
    }
    response = client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 200
    data = response.json()
    assert data["user"]["email"] == "loginuser@example.com"
    assert "access_token" in data
    assert "stegovault_session" in response.cookies


# 6. Incorrect Password Login
def test_login_incorrect_password():
    """Test login with incorrect password returns generic 401."""
    reg_payload = {
        "email": "loginuser2@example.com",
        "password": "StrongPassword123!",
    }
    client.post("/api/auth/register", json=reg_payload)

    login_payload = {
        "email": "loginuser2@example.com",
        "password": "WrongPassword999!",
    }
    response = client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password."


# 7. Non-existent User Login
def test_login_nonexistent_user():
    """Test login with non-existent email returns generic 401."""
    login_payload = {
        "email": "ghost@example.com",
        "password": "SomePassword123!",
    }
    response = client.post("/api/auth/login", json=login_payload)
    assert response.status_code == 401
    assert response.json()["detail"] == "Invalid email or password."


# 8. GET /api/auth/me Authenticated vs Unauthenticated
def test_get_me():
    """Test GET /api/auth/me endpoint."""
    # Unauthenticated
    unauth_res = client.get("/api/auth/me")
    assert unauth_res.status_code == 401

    # Authenticated via login cookie
    reg_payload = {"email": "me@example.com", "password": "StrongPassword123!"}
    reg_res = client.post("/api/auth/register", json=reg_payload)
    assert reg_res.status_code == 201

    auth_res = client.get("/api/auth/me", cookies=reg_res.cookies)
    assert auth_res.status_code == 200
    assert auth_res.json()["email"] == "me@example.com"

    # Authenticated via Bearer header
    token = reg_res.json()["access_token"]
    bearer_res = client.get(
        "/api/auth/me",
        headers={"Authorization": f"Bearer {token}"},
    )
    assert bearer_res.status_code == 200
    assert bearer_res.json()["email"] == "me@example.com"


# 9. Logout
def test_logout():
    """Test logout clears session cookie."""
    reg_payload = {"email": "logout@example.com", "password": "StrongPassword123!"}
    reg_res = client.post("/api/auth/register", json=reg_payload)

    logout_res = client.post("/api/auth/logout", cookies=reg_res.cookies)
    assert logout_res.status_code == 200

    # Verify subsequent call fails
    me_res = client.get("/api/auth/me", cookies=logout_res.cookies)
    assert me_res.status_code == 401


# 10. Protected Stego Endpoints Without Authentication
def test_protected_endpoints_unauthenticated():
    """Test that encode, decode, analyze reject unauthenticated requests with 401."""
    png_bytes = _create_test_png()
    files = {"image": ("test.png", png_bytes, "image/png")}

    # Encode without auth
    encode_res = client.post(
        "/api/stego/encode",
        files=files,
        data={"message": "Secret", "password": "Pass"},
    )
    assert encode_res.status_code == 401

    # Decode without auth
    decode_res = client.post(
        "/api/stego/decode",
        files=files,
        data={"password": "Pass"},
    )
    assert decode_res.status_code == 401

    # Analyze without auth
    analyze_res = client.post(
        "/api/stego/analyze",
        files={"image": ("test.png", png_bytes, "image/png")},
    )
    assert analyze_res.status_code == 401


# 11. Protected Stego Endpoints With Authentication
def test_protected_endpoints_authenticated():
    """Test that encode, decode, analyze succeed with valid authentication."""
    reg_payload = {"email": "stegouser@example.com", "password": "StrongPassword123!"}
    reg_res = client.post("/api/auth/register", json=reg_payload)
    cookies = reg_res.cookies

    png_bytes = _create_test_png()
    files = {"image": ("test.png", png_bytes, "image/png")}
    data = {"message": "Top Secret Briefing", "password": "VaultPass123!"}

    # Encode with auth
    encode_res = client.post(
        "/api/stego/encode",
        files=files,
        data=data,
        cookies=cookies,
    )
    assert encode_res.status_code == 200
    stego_png = encode_res.content

    # Decode with auth
    decode_res = client.post(
        "/api/stego/decode",
        files={"image": ("stego.png", stego_png, "image/png")},
        data={"password": "VaultPass123!"},
        cookies=cookies,
    )
    assert decode_res.status_code == 200
    assert decode_res.json()["message"] == "Top Secret Briefing"

    # Analyze with auth
    analyze_res = client.post(
        "/api/stego/analyze",
        files={"image": ("stego.png", stego_png, "image/png")},
        cookies=cookies,
    )
    assert analyze_res.status_code == 200
    assert analyze_res.json()["has_stego_payload"] is True


# 12. Plaintext Password and Hash Integrity Verification
def test_password_hashing_security():
    """Verify passwords are stored as Argon2id hashes and plaintext is never persisted."""
    reg_payload = {"email": "hashcheck@example.com", "password": "MySecretPassword123!"}
    client.post("/api/auth/register", json=reg_payload)

    db = SessionLocal()
    user = db.query(User).filter(User.email == "hashcheck@example.com").first()
    db.close()

    assert user is not None
    assert user.password_hash != "MySecretPassword123!"
    assert user.password_hash.startswith("$argon2id$")
