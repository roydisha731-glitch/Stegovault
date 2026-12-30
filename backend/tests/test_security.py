"""Comprehensive Pytest Security & Hardening Test Suite for StegoVault."""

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

from app.main import app
from app.core.config import settings

client = TestClient(app)


def _create_test_png(width=100, height=100, mode="RGB", color=(40, 60, 80)) -> bytes:
    """Helper to generate an in-memory PNG image."""
    img = Image.new(mode, (width, height), color=color)
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    return buffer.getvalue()


# 1. Oversized Upload (Exceeding MAX_FILE_SIZE_BYTES)
def test_security_oversized_file_upload(monkeypatch):
    """Verify that uploads exceeding MAX_FILE_SIZE_BYTES are rejected with HTTP 413."""
    # Temporarily set limit to 100 bytes for fast testing
    monkeypatch.setattr(settings, "MAX_FILE_SIZE_BYTES", 100)
    # 100x100 PNG is ~293 bytes, which exceeds 100 bytes
    large_png = _create_test_png(100, 100)

    response = client.post(
        "/api/stego/encode",
        files={"image": ("large.png", large_png, "image/png")},
        data={"message": "Secret", "password": "StrongPassphrase12!"},
    )
    assert response.status_code == 413
    assert "exceeds maximum allowable limit" in response.json()["detail"].lower()


# 2. File Extension Spoofing (Magic byte verification)
def test_security_extension_spoofing_rejected():
    """Verify that uploading a text/exe file renamed to .png is rejected by magic byte inspection."""
    fake_png = b"MZ\x90\x00\x03\x00\x00\x00ExecutableBinaryDataHere"

    response = client.post(
        "/api/stego/encode",
        files={"image": ("malicious.png", fake_png, "image/png")},
        data={"message": "Secret", "password": "StrongPassphrase12!"},
    )
    assert response.status_code == 400
    assert "does not match" in response.json()["detail"].lower()


# 3. Oversized Image Dimensions / Decompression Bomb Protection
def test_security_oversized_image_dimensions(monkeypatch):
    """Verify that image dimensions exceeding MAX_IMAGE_DIMENSION are rejected."""
    monkeypatch.setattr(settings, "MAX_IMAGE_DIMENSION", 100)
    oversized_dim_png = _create_test_png(150, 150)

    response = client.post(
        "/api/stego/encode",
        files={"image": ("oversized.png", oversized_dim_png, "image/png")},
        data={"message": "Secret", "password": "StrongPassphrase12!"},
    )
    assert response.status_code == 400
    assert "exceed maximum allowable bounds" in response.json()["detail"].lower()


# 4. Empty Message or Whitespace Only Rejection
def test_security_empty_or_whitespace_message():
    """Verify empty secret message is rejected with clean error."""
    png = _create_test_png(50, 50)
    response = client.post(
        "/api/stego/encode",
        files={"image": ("test.png", png, "image/png")},
        data={"message": "", "password": "StrongPassphrase12!"},
    )
    assert response.status_code in (400, 422)


# 5. Empty Password Rejection
def test_security_empty_password():
    """Verify empty password is rejected with clean error."""
    png = _create_test_png(50, 50)
    response = client.post(
        "/api/stego/encode",
        files={"image": ("test.png", png, "image/png")},
        data={"message": "Secret", "password": "   "},
    )
    assert response.status_code == 400
    assert "password cannot be empty" in response.json()["detail"].lower()


# 6. Tampered Ciphertext Authentication Failure
def test_security_tampered_stego_bits():
    """Verify modifying bits in the stego image fails authenticated decryption cleanly."""
    png = _create_test_png(80, 80)
    encode_res = client.post(
        "/api/stego/encode",
        files={"image": ("test.png", png, "image/png")},
        data={"message": "Authenticated Message", "password": "StrongPassphrase12!"},
    )
    assert encode_res.status_code == 200
    stego_bytes = bytearray(encode_res.content)

    # Tamper with the bytes near the end of the PNG stream
    stego_bytes[len(stego_bytes) // 2] ^= 0x55

    decode_res = client.post(
        "/api/stego/decode",
        files={"image": ("stego.png", bytes(stego_bytes), "image/png")},
        data={"password": "StrongPassphrase12!"},
    )
    # Must fail safely with 400, never leaking data or stack traces
    assert decode_res.status_code == 400
    detail = decode_res.json()["detail"]
    assert "Traceback" not in detail
    assert "Password" not in detail or "incorrect password" in detail.lower()


# 7. No Stack Trace or Path Leakage
def test_security_error_response_sanitization():
    """Verify that unhandled or domain errors do not leak stack traces or internal filesystem paths."""
    garbage_bytes = b"\x89PNG\r\n\x1a\nCorruptedChunkDataHere"
    response = client.post(
        "/api/stego/decode",
        files={"image": ("corrupted.png", garbage_bytes, "image/png")},
        data={"password": "StrongPassphrase12!"},
    )
    assert response.status_code == 400
    detail = response.json()["detail"]
    assert "Traceback" not in detail
    assert "C:\\" not in detail
    assert "/Users/" not in detail
    assert ".py" not in detail

def test_path_traversal_filename_handling():
    """Verify that malicious filenames do not cause path traversal or exceptions."""
    png = _create_test_png(50, 50)
    
    # Send a malicious filename
    response = client.post(
        "/api/stego/encode",
        files={"image": ("../../../etc/passwd.png", png, "image/png")},
        data={"message": "Safe", "password": "StrongPassphrase12!"},
    )
    
    # Should succeed because the app ignores the filename and processes in memory
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"
