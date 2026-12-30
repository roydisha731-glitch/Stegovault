"""Comprehensive Pytest test suite for StegoVault FastAPI REST API endpoints."""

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

client = TestClient(app)


def _create_test_png(width=100, height=100, mode="RGB", color=(40, 60, 80)) -> bytes:
    """Helper to generate an in-memory PNG image."""
    img = Image.new(mode, (width, height), color=color)
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    return buffer.getvalue()


# 1. Health Endpoint
def test_api_health_endpoint():
    """Verify GET /api/health returns 200 OK and status ok."""
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


# 2. Successful Encode
def test_api_encode_success():
    """Verify POST /api/stego/encode returns a valid stego PNG file."""
    png_bytes = _create_test_png(100, 100)
    files = {"image": ("test.png", png_bytes, "image/png")}
    data = {
        "message": "Top secret intelligence briefing 2026",
        "password": "StrongVaultPassword!123",
    }

    response = client.post("/api/stego/encode", files=files, data=data)
    assert response.status_code == 200
    assert response.headers["content-type"] == "image/png"
    assert len(response.content) > 0

    # Verify returned bytes form a valid PNG image
    stego_img = Image.open(io.BytesIO(response.content))
    assert stego_img.format == "PNG"
    assert stego_img.size == (100, 100)


# 3. Successful Decode
def test_api_decode_success():
    """Verify POST /api/stego/decode extracts plaintext from encoded stego image."""
    png_bytes = _create_test_png(100, 100)
    secret_msg = "Classified StegoVault Payload"
    password = "MySecurePassword#1"

    # 1. Encode
    encode_res = client.post(
        "/api/stego/encode",
        files={"image": ("test.png", png_bytes, "image/png")},
        data={"message": secret_msg, "password": password},
    )
    assert encode_res.status_code == 200
    stego_bytes = encode_res.content

    # 2. Decode
    decode_res = client.post(
        "/api/stego/decode",
        files={"image": ("stego.png", stego_bytes, "image/png")},
        data={"password": password},
    )
    assert decode_res.status_code == 200
    json_data = decode_res.json()
    assert json_data["success"] is True
    assert json_data["message"] == secret_msg


# 4. Encode then Decode returns exact original message (Unicode / Emojis)
def test_api_encode_decode_roundtrip_unicode():
    """Verify end-to-end exact match across multi-lingual unicode and emojis."""
    png_bytes = _create_test_png(120, 120, mode="RGBA", color=(10, 20, 30, 200))
    secret_msg = "🔐 Multilingual Secret: 秘密 / سر / 🚀🛡️💎"
    password = "UnicodePassphrase_🔑"

    encode_res = client.post(
        "/api/stego/encode",
        files={"image": ("carrier.png", png_bytes, "image/png")},
        data={"message": secret_msg, "password": password},
    )
    assert encode_res.status_code == 200

    decode_res = client.post(
        "/api/stego/decode",
        files={"image": ("carrier.png", encode_res.content, "image/png")},
        data={"password": password},
    )
    assert decode_res.status_code == 200
    assert decode_res.json()["message"] == secret_msg


# 5. Wrong Password returns clean API error
def test_api_decode_wrong_password():
    """Verify wrong password returns HTTP 400 with descriptive error detail."""
    png_bytes = _create_test_png(80, 80)
    encode_res = client.post(
        "/api/stego/encode",
        files={"image": ("test.png", png_bytes, "image/png")},
        data={"message": "Secret", "password": "CorrectPassword"},
    )
    stego_bytes = encode_res.content

    decode_res = client.post(
        "/api/stego/decode",
        files={"image": ("stego.png", stego_bytes, "image/png")},
        data={"password": "IncorrectPassword"},
    )
    assert decode_res.status_code == 400
    detail = decode_res.json()["detail"]
    assert "Decryption failed" in detail or "incorrect password" in detail


# 6. Oversized Message returns capacity error
def test_api_encode_oversized_message():
    """Verify attempting to embed data exceeding capacity returns HTTP 400 with capacity info."""
    tiny_png = _create_test_png(6, 6)  # 6x6 RGB has negligible capacity
    huge_msg = "This text is far too big for a tiny 6x6 pixel image carrier!" * 10

    response = client.post(
        "/api/stego/encode",
        files={"image": ("tiny.png", tiny_png, "image/png")},
        data={"message": huge_msg, "password": "StrongPassphrase12!"},
    )
    assert response.status_code == 400
    assert "too large" in response.json()["detail"].lower()


# 7. Invalid Image (corrupted bytes)
def test_api_invalid_image_corrupted_data():
    """Verify passing non-image / corrupted binary data returns HTTP 400."""
    fake_png_bytes = b"NOT_A_REAL_PNG_HEADER_DATA_12345"

    response = client.post(
        "/api/stego/encode",
        files={"image": ("corrupted.png", fake_png_bytes, "image/png")},
        data={"message": "Secret", "password": "StrongPassphrase12!"},
    )
    assert response.status_code == 400
    assert "Invalid image" in response.json()["detail"]


# 8. Missing Fields
def test_api_missing_required_fields():
    """Verify missing fields (like missing message or image) returns validation error."""
    # Missing message
    png_bytes = _create_test_png(50, 50)
    response = client.post(
        "/api/stego/encode",
        files={"image": ("test.png", png_bytes, "image/png")},
        data={"password": "StrongPassphrase12!"},
    )
    assert response.status_code == 422

    # Missing password in decode
    response2 = client.post(
        "/api/stego/decode",
        files={"image": ("test.png", png_bytes, "image/png")},
        data={},
    )
    assert response2.status_code == 422


# 9. Unsupported File / Non-PNG format
def test_api_unsupported_file_format():
    """Verify non-PNG formats (e.g., JPEG or text files) are rejected."""
    # Create JPEG
    img = Image.new("RGB", (50, 50), color=(100, 100, 100))
    jpeg_buffer = io.BytesIO()
    img.save(jpeg_buffer, format="JPEG")
    jpeg_bytes = jpeg_buffer.getvalue()

    response = client.post(
        "/api/stego/encode",
        files={"image": ("test.jpg", jpeg_bytes, "image/jpeg")},
        data={"message": "Secret", "password": "StrongPassphrase12!"},
    )
    assert response.status_code == 400
    assert "Unsupported image format" in response.json()["detail"]


# 10. Analyze Endpoint
def test_api_analyze_clean_and_stego_images():
    """Verify POST /api/stego/analyze correctly detects image dimensions, capacity, and payload."""
    # 1. Clean image analysis
    clean_png = _create_test_png(120, 80, mode="RGB")
    res_clean = client.post(
        "/api/stego/analyze",
        files={"image": ("clean.png", clean_png, "image/png")},
    )
    assert res_clean.status_code == 200
    data_clean = res_clean.json()
    assert data_clean["width"] == 120
    assert data_clean["height"] == 80
    assert data_clean["mode"] == "RGB"
    assert data_clean["file_size"] == len(clean_png)
    assert data_clean["capacity_bytes"] == (120 * 80 * 3) // 8 - 12
    assert data_clean["has_stego_payload"] is False

    # 2. Stego image analysis
    encode_res = client.post(
        "/api/stego/encode",
        files={"image": ("clean.png", clean_png, "image/png")},
        data={"message": "Embedded Payload", "password": "StrongPassphrase12!"},
    )
    assert encode_res.status_code == 200
    stego_png = encode_res.content

    res_stego = client.post(
        "/api/stego/analyze",
        files={"image": ("stego.png", stego_png, "image/png")},
    )
    assert res_stego.status_code == 200
    data_stego = res_stego.json()
    assert data_stego["has_stego_payload"] is True


# 11. Decode image without payload / corrupted payload
def test_api_decode_image_without_payload():
    """Verify attempting to decode an image with no hidden payload returns HTTP 400."""
    clean_png = _create_test_png(60, 60)
    response = client.post(
        "/api/stego/decode",
        files={"image": ("clean.png", clean_png, "image/png")},
        data={"password": "AnyPassword"},
    )
    assert response.status_code == 400
    assert "No valid StegoVault payload detected" in response.json()["detail"]


# 12. API error response format validation
def test_api_error_response_structure():
    """Verify error responses return consistent JSON with 'detail' key and no stack traces."""
    clean_png = _create_test_png(50, 50)
    response = client.post(
        "/api/stego/decode",
        files={"image": ("clean.png", clean_png, "image/png")},
        data={"password": "Password"},
    )
    assert response.status_code == 400
    json_resp = response.json()
    assert isinstance(json_resp, dict)
    assert "detail" in json_resp
    assert "Traceback" not in json_resp["detail"]
