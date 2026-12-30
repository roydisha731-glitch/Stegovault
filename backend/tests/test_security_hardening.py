"""Regression test suite for StegoVault security hardening, Scrypt v2, concurrency limits,
and reliability fixes (S1-S15, D2, D4).
"""

import asyncio
import io
import os
import sys
from pathlib import Path

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy.exc import IntegrityError

# Ensure backend directory is in python path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.api.deps import get_current_active_user
from app.core.concurrency import acquire_crypto_slot, run_bounded_crypto
from app.core.config import DEFAULT_DEV_AUTH_SECRET, Settings, settings
from app.core.database import SessionLocal, get_db
from app.core.exceptions import StegoCryptoError, StegoDecryptionError
from app.core.rate_limit import get_client_ip
from app.main import app
from app.models.audit import AuditLog
from app.services.audit import AuditService
from app.services.auth import AuthService
from app.services.encryption import (
    CRYPTO_MAGIC,
    CRYPTO_VERSION_V1,
    CRYPTO_VERSION_V2,
    KDF_PARAMS_SIZE_V2,
    SALT_SIZE,
    SCRYPT_V2_LOG2_N,
    SCRYPT_V2_P,
    SCRYPT_V2_R,
    decrypt_data,
    encrypt_data,
    is_encrypted_payload,
)
from app.services.steganography import encode_message

client = TestClient(app)


def _create_test_png(width=100, height=100, mode="RGB", color=(30, 50, 70)) -> bytes:
    img = Image.new(mode, (width, height), color=color)
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


# ==============================================================================
# D2: OWASP-aligned Scrypt v2 + v1 Backward Compatibility + Header Anti-DoS
# ==============================================================================
def test_scrypt_v2_header_and_roundtrip():
    """Verify new encryptions emit v2 header with OWASP Scrypt N=2^17, r=8, p=1."""
    ct = encrypt_data("Classified v2 secret", "StrongPassphrase123!")
    assert is_encrypted_payload(ct)
    assert ct[:4] == CRYPTO_MAGIC
    assert ct[4] == CRYPTO_VERSION_V2
    assert ct[5] == SCRYPT_V2_LOG2_N  # 17 (N = 131072)
    assert ct[6] == SCRYPT_V2_R       # 8
    assert ct[7] == SCRYPT_V2_P       # 1
    assert decrypt_data(ct, "StrongPassphrase123!") == "Classified v2 secret"


def test_scrypt_v1_backward_compatibility_and_short_passphrase_decode():
    """Verify legacy v1 (N=2^14) images with short passphrases still decode cleanly via API."""
    legacy_password = "OldKey"  # < 12 chars (legacy)
    legacy_secret = "Legacy v1 payload from earlier StegoVault release"

    v1_payload = encrypt_data(legacy_secret, legacy_password, version=CRYPTO_VERSION_V1)
    assert is_encrypted_payload(v1_payload)
    assert v1_payload[4] == CRYPTO_VERSION_V1

    cover = Image.new("RGB", (100, 100), color=(20, 40, 60))
    stego_img = encode_message(cover, v1_payload)
    buf = io.BytesIO()
    stego_img.save(buf, format="PNG")
    stego_png = buf.getvalue()

    res = client.post(
        "/api/stego/decode",
        files={"image": ("legacy_v1.png", stego_png, "image/png")},
        data={"password": legacy_password},
    )
    assert res.status_code == 200
    assert res.json() == {"success": True, "message": legacy_secret}


def test_scrypt_v2_tampered_kdf_params_fail_authentication():
    """Verify modifying KDF params or salt in v2 AAD fails GCM authentication."""
    ct = bytearray(encrypt_data("Integrity test", "StrongPassphrase123!"))
    # Downgrade log2_n from 17 to 14 (still within valid bounds, so AAD must catch it)
    ct[5] = 14
    with pytest.raises(StegoDecryptionError):
        decrypt_data(bytes(ct), "StrongPassphrase123!")


def test_scrypt_v2_malicious_high_cost_rejected_before_kdf():
    """Verify crafted v2 header with excessive N (e.g. 2^24) is rejected immediately."""
    # Construct a fake v2 header requesting N = 2^24 (~16 GiB RAM)
    malicious_payload = (
        CRYPTO_MAGIC
        + bytes([CRYPTO_VERSION_V2, 24, 8, 1])
        + os.urandom(SALT_SIZE)
        + os.urandom(12)
        + os.urandom(32)
    )
    with pytest.raises(StegoCryptoError) as excinfo:
        decrypt_data(malicious_payload, "AnyPassword123!")
    assert "scrypt" in str(excinfo.value).lower()


# ==============================================================================
# D2: Concurrency & Memory Protection for Memory-Hard Scrypt Operations
# ==============================================================================
def test_crypto_concurrency_semaphore_returns_503_when_saturated(monkeypatch):
    """Verify bounded crypto concurrency rejects excess bursts with HTTP 503 + Retry-After."""
    monkeypatch.setattr(settings, "MAX_CONCURRENT_CRYPTO_OPS", 1)
    monkeypatch.setattr(settings, "CRYPTO_ACQUIRE_TIMEOUT_SECONDS", 0.05)

    async def _run():
        async with acquire_crypto_slot():
            # While the single slot is held, a second concurrent crypto call must fail with 503
            with pytest.raises(HTTPException) as excinfo:
                await run_bounded_crypto(lambda: "should-not-run")
            assert excinfo.value.status_code == 503
            assert excinfo.value.headers.get("Retry-After") == "5"

    asyncio.run(_run())


# ==============================================================================
# D4: Minimum 12-Character Passphrase Policy on Newly Encoded Messages
# ==============================================================================
def test_encode_rejects_passphrase_shorter_than_12_chars():
    """Verify /api/stego/encode rejects passphrases shorter than 12 characters."""
    png = _create_test_png(60, 60)
    res = client.post(
        "/api/stego/encode",
        files={"image": ("carrier.png", png, "image/png")},
        data={"message": "Secret", "password": "ElevenChars"},  # 11 chars
    )
    assert res.status_code == 400
    assert "at least 12 characters" in res.json()["detail"].lower()


def test_encode_accepts_exact_12_char_passphrase():
    """Verify /api/stego/encode accepts a 12-character passphrase."""
    png = _create_test_png(80, 80)
    res = client.post(
        "/api/stego/encode",
        files={"image": ("carrier.png", png, "image/png")},
        data={"message": "Secret", "password": "TwelveChars!"},  # 12 chars
    )
    assert res.status_code == 200
    assert res.headers["content-type"] == "image/png"


# ==============================================================================
# S1: X-Forwarded-For Spoofing Cannot Bypass Rate Limits or Forge Audit IPs
# ==============================================================================
def test_xff_header_spoofing_cannot_bypass_login_rate_limit(monkeypatch):
    """Verify rotating X-Forwarded-For headers cannot bypass login rate limiting by default."""
    monkeypatch.setattr(settings, "TRUST_PROXY_HEADERS", False)

    for i in range(5):
        res = client.post(
            "/api/auth/login",
            json={"email": "victim@example.com", "password": "WrongPassword123!"},
            headers={"X-Forwarded-For": f"198.51.100.{i + 1}"},
        )
        assert res.status_code == 401

    res_limited = client.post(
        "/api/auth/login",
        json={"email": "victim@example.com", "password": "WrongPassword123!"},
        headers={"X-Forwarded-For": "198.51.100.99"},
    )
    assert res_limited.status_code == 429


def test_trusted_proxy_uses_rightmost_untrusted_ip(monkeypatch):
    """When behind a trusted proxy, client-prepended XFF entries are ignored."""
    monkeypatch.setattr(settings, "TRUST_PROXY_HEADERS", True)
    monkeypatch.setattr(settings, "TRUSTED_PROXIES", ["127.0.0.1"])

    class DummyClient:
        host = "127.0.0.1"

    class DummyRequest:
        client = DummyClient()
        headers = {"X-Forwarded-For": "1.2.3.4, 203.0.113.42, 127.0.0.1"}

    assert get_client_ip(DummyRequest()) == "203.0.113.42"


# ==============================================================================
# S2: Production Security Validation Fail-Fast
# ==============================================================================
def test_production_config_rejects_default_or_weak_secret():
    with pytest.raises(RuntimeError, match="AUTH_SECRET_KEY"):
        Settings(
            ENVIRONMENT="production",
            AUTH_SECRET_KEY=DEFAULT_DEV_AUTH_SECRET,
            CORS_ORIGINS=["https://stegovault.example.com"],
            COOKIE_SECURE=True,
        ).validate_runtime_security()

    with pytest.raises(RuntimeError, match="AUTH_SECRET_KEY"):
        Settings(
            ENVIRONMENT="production",
            AUTH_SECRET_KEY="too-short-secret",
            CORS_ORIGINS=["https://stegovault.example.com"],
            COOKIE_SECURE=True,
        ).validate_runtime_security()


def test_production_config_rejects_wildcard_cors_and_insecure_cookie():
    strong_secret = "a" * 64
    with pytest.raises(RuntimeError, match="CORS_ORIGINS"):
        Settings(
            ENVIRONMENT="production",
            AUTH_SECRET_KEY=strong_secret,
            CORS_ORIGINS=["*"],
            COOKIE_SECURE=True,
        ).validate_runtime_security()

    with pytest.raises(RuntimeError, match="COOKIE_SECURE"):
        Settings(
            ENVIRONMENT="production",
            AUTH_SECRET_KEY=strong_secret,
            CORS_ORIGINS=["https://stegovault.example.com"],
            COOKIE_SECURE=False,
        ).validate_runtime_security()

    # Valid production config passes cleanly
    Settings(
        ENVIRONMENT="production",
        AUTH_SECRET_KEY=strong_secret,
        CORS_ORIGINS=["https://stegovault.example.com"],
        COOKIE_SECURE=True,
        COOKIE_SAMESITE="lax",
    ).validate_runtime_security()


# ==============================================================================
# S4: Constant-Time Login Mitigation for Unknown Emails
# ==============================================================================
def test_login_unknown_user_executes_dummy_argon2_verification(monkeypatch):
    """Verify unknown email login invokes dummy Argon2id verification to mitigate timing leaks."""
    called = {"count": 0}
    from app.services import auth as auth_service_mod

    orig_dummy = auth_service_mod.verify_dummy_password

    def spy_dummy(pw):
        called["count"] += 1
        return orig_dummy(pw)

    monkeypatch.setattr(auth_service_mod, "verify_dummy_password", spy_dummy)

    res = client.post(
        "/api/auth/login",
        json={"email": "doesnotexist@example.com", "password": "SomePassword123!"},
    )
    assert res.status_code == 401
    assert res.json()["detail"] == "Invalid email or password."
    assert called["count"] == 1


# ==============================================================================
# S5: Pre-Load Dimension Validation (No Pixel Allocation for Oversized Images)
# ==============================================================================
def test_oversized_dimensions_rejected_before_image_load(monkeypatch):
    """Verify Pillow Image.load() is NOT called when dimensions exceed MAX_IMAGE_DIMENSION."""
    monkeypatch.setattr(settings, "MAX_IMAGE_DIMENSION", 64)
    oversized_png = _create_test_png(128, 128)

    load_called = {"called": False}
    orig_load = Image.Image.load

    def guard_load(self, *args, **kwargs):
        load_called["called"] = True
        return orig_load(self, *args, **kwargs)

    monkeypatch.setattr(Image.Image, "load", guard_load)

    res = client.post(
        "/api/stego/analyze",
        files={"image": ("oversized.png", oversized_png, "image/png")},
    )
    assert res.status_code == 400
    assert "exceed maximum allowable bounds" in res.json()["detail"].lower()
    assert load_called["called"] is False


# ==============================================================================
# S7: Sanitized Embedding Error Detail
# ==============================================================================
def test_unexpected_embedding_error_does_not_leak_internal_details(monkeypatch):
    """Verify unexpected internal exceptions during encode return a sanitized message."""
    from app.api.endpoints import stego as stego_mod

    def boom(*args, **kwargs):
        raise RuntimeError("INTERNAL_SECRET_PATH=/var/private/key.pem")

    monkeypatch.setattr(stego_mod, "encode_message", boom)

    png = _create_test_png(80, 80)
    res = client.post(
        "/api/stego/encode",
        files={"image": ("carrier.png", png, "image/png")},
        data={"message": "Secret", "password": "StrongPassphrase12!"},
    )
    assert res.status_code == 400
    detail = res.json()["detail"]
    assert "INTERNAL_SECRET_PATH" not in detail
    assert "/var/private" not in detail


# ==============================================================================
# S9 & S11: Audit Header Truncation & Rollback-Safe Resilience
# ==============================================================================
def test_audit_truncates_oversized_user_agent_and_never_crashes():
    """Verify a 1000-character User-Agent header is truncated to 255 chars in audit_logs."""
    long_ua = "MaliciousAgent/" + ("A" * 1000)
    res = client.post(
        "/api/auth/register",
        json={"email": "ua_test@example.com", "password": "StrongPassword123!"},
        headers={"User-Agent": long_ua},
    )
    assert res.status_code == 201

    db = SessionLocal()
    try:
        entry = db.query(AuditLog).filter(AuditLog.action == "REGISTER").first()
        assert entry is not None
        assert entry.user_agent is not None
        assert len(entry.user_agent) == 255
    finally:
        db.close()


def test_audit_failure_rolls_back_without_crashing():
    """Verify a DB commit failure inside AuditService.log_action returns None safely."""

    class FailingSession:
        def __init__(self):
            self.rolled_back = False

        def add(self, obj):
            pass

        def commit(self):
            raise RuntimeError("simulated database failure")

        def rollback(self):
            self.rolled_back = True

        def refresh(self, obj):
            pass

    fake_db = FailingSession()
    result = AuditService.log_action(fake_db, "user-1", "ENCODE", "SUCCESS")
    assert result is None
    assert fake_db.rolled_back is True


# ==============================================================================
# S10: Race-Safe Duplicate Registration (IntegrityError -> HTTP 409)
# ==============================================================================
def test_register_integrity_error_returns_409():
    """Verify unique-constraint race condition translates cleanly to HTTP 409 Conflict."""

    class RaceSession:
        def __init__(self):
            self.rolled_back = False

        def add(self, obj):
            pass

        def commit(self):
            raise IntegrityError("INSERT", {}, Exception("UNIQUE constraint failed: users.email"))

        def rollback(self):
            self.rolled_back = True

        def refresh(self, obj):
            pass

    fake_db = RaceSession()
    with pytest.raises(HTTPException) as excinfo:
        AuthService._persist_new_user(fake_db, "race@example.com", "$argon2id$hash")
    assert excinfo.value.status_code == 409
    assert fake_db.rolled_back is True


# ==============================================================================
# S12: Logout Clears Expired/Invalid Session Cookie Without 401
# ==============================================================================
def test_logout_clears_invalid_or_expired_cookie():
    """Verify POST /api/auth/logout succeeds and deletes cookie even if token is invalid."""
    # Temporarily remove auth override so real cookie dependency runs
    saved = dict(app.dependency_overrides)
    app.dependency_overrides.pop(get_current_active_user, None)
    try:
        res = client.post(
            "/api/auth/logout",
            cookies={"stegovault_session": "expired.or.invalid.jwt"},
        )
        assert res.status_code == 200
        set_cookie = res.headers.get("set-cookie", "").lower()
        assert "stegovault_session=" in set_cookie
        assert "max-age=0" in set_cookie or "expires=" in set_cookie
    finally:
        app.dependency_overrides.clear()
        app.dependency_overrides.update(saved)


# ==============================================================================
# S14: CSRF Origin Verification & Security Headers
# ==============================================================================
def test_csrf_rejects_untrusted_origin_on_cookie_authenticated_mutation():
    """Verify cookie-authenticated POST with untrusted Origin is rejected with HTTP 403."""
    res = client.post(
        "/api/auth/logout",
        cookies={"stegovault_session": "dummy-cookie-value"},
        headers={"Origin": "https://evil-attacker.example"},
    )
    assert res.status_code == 403
    assert "csrf" in res.json()["detail"].lower()


def test_csrf_allows_trusted_origin_on_cookie_authenticated_mutation():
    """Verify cookie-authenticated POST with trusted Origin proceeds normally."""
    res = client.post(
        "/api/auth/logout",
        cookies={"stegovault_session": "dummy-cookie-value"},
        headers={"Origin": "http://localhost:5173"},
    )
    assert res.status_code == 200


def test_security_and_cache_control_headers_present():
    """Verify hardened security headers and Cache-Control: no-store on sensitive routes."""
    res = client.post(
        "/api/auth/login",
        json={"email": "nobody@example.com", "password": "WrongPassword123!"},
    )
    assert res.headers.get("x-content-type-options") == "nosniff"
    assert res.headers.get("x-frame-options") == "DENY"
    assert res.headers.get("referrer-policy") == "strict-origin-when-cross-origin"
    assert res.headers.get("cache-control") == "no-store"
