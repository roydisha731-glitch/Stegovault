"""Comprehensive Pytest test suite for StegoVault Image Analysis & Fidelity Metrics."""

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
from app.services.analysis import calculate_image_metrics, calculate_fidelity_metrics, calculate_advanced_metrics
from app.services.steganography import encode_message
from app.core.exceptions import StegoImageError

client = TestClient(app)


def _create_test_png(width=100, height=100, mode="RGB", color=(40, 60, 80)) -> bytes:
    """Helper to generate an in-memory PNG image."""
    img = Image.new(mode, (width, height), color=color)
    buffer = io.BytesIO()
    img.save(buffer, format="PNG")
    return buffer.getvalue()


# 1. calculate_image_metrics unit tests
def test_calculate_image_metrics():
    """Verify structural metrics extraction."""
    img = Image.new("RGB", (120, 80), color=(50, 70, 90))
    metrics = calculate_image_metrics(img, file_size_bytes=5000)

    assert metrics["width"] == 120
    assert metrics["height"] == 80
    assert metrics["mode"] == "RGB"
    assert metrics["file_size"] == 5000
    assert metrics["capacity_bytes"] == (120 * 80 * 3) // 8 - 12
    assert metrics["has_stego_payload"] is False


def test_calculate_advanced_metrics():
    """Verify advanced metrics computation."""
    img = Image.new("RGB", (100, 100), color=(50, 70, 90))
    adv = calculate_advanced_metrics(img)
    
    assert "entropy" in adv
    assert "chi_square" in adv
    assert "lsb" in adv
    assert "histogram" in adv
    assert adv["entropy"] >= 0.0
    assert len(adv["histogram"]["r"]) == 256
    
    # Modify one pixel
    img.putpixel((0,0), (51, 71, 91))
    adv2 = calculate_advanced_metrics(img)
    assert adv2["entropy"] > 0.0


# 2. calculate_fidelity_metrics identical images
def test_calculate_fidelity_identical_images():
    """Verify MSE is 0 and PSNR is infinity when comparing identical images."""
    img1 = Image.new("RGB", (100, 100), color=(50, 50, 50))
    img2 = Image.new("RGB", (100, 100), color=(50, 50, 50))

    fidelity = calculate_fidelity_metrics(img1, img2)
    assert fidelity["mse"] == 0.0
    assert fidelity["psnr"] is None
    assert fidelity["identical"] is True
    assert "Identical" in fidelity["psnr_display"]


# 3. calculate_fidelity_metrics stego vs original
def test_calculate_fidelity_stego_vs_original():
    """Verify MSE and PSNR are computed properly when payload is embedded."""
    orig_img = Image.new("RGB", (100, 100), color=(60, 80, 100))
    stego_img = encode_message(orig_img, "Secret payload for fidelity testing", password="Key1")

    fidelity = calculate_fidelity_metrics(orig_img, stego_img)
    assert fidelity["mse"] > 0.0
    assert fidelity["mse"] < 1.0  # LSB differences are very small
    assert fidelity["psnr"] is not None
    assert fidelity["psnr"] > 50.0  # High visual fidelity
    assert fidelity["identical"] is False
    assert "dB" in fidelity["psnr_display"]


# 4. calculate_fidelity_metrics dimension mismatch
def test_calculate_fidelity_dimension_mismatch():
    """Verify comparing different sized images raises StegoImageError."""
    img1 = Image.new("RGB", (100, 100))
    img2 = Image.new("RGB", (120, 120))

    with pytest.raises(StegoImageError) as excinfo:
        calculate_fidelity_metrics(img1, img2)
    assert "dimensions do not match" in str(excinfo.value)


# 5. API /api/stego/analyze dual upload comparison
def test_api_analyze_dual_upload_comparison():
    """Verify POST /api/stego/analyze computes MSE/PSNR when original_image is provided."""
    orig_png = _create_test_png(80, 80)
    
    # Encode message
    encode_res = client.post(
        "/api/stego/encode",
        files={"image": ("orig.png", orig_png, "image/png")},
        data={"message": "Classified Data", "password": "StrongPassphrase12!"},
    )
    assert encode_res.status_code == 200
    stego_png = encode_res.content

    # Analyze with dual upload
    res = client.post(
        "/api/stego/analyze",
        files={
            "image": ("stego.png", stego_png, "image/png"),
            "original_image": ("orig.png", orig_png, "image/png"),
        },
    )
    assert res.status_code == 200
    data = res.json()
    assert data["has_stego_payload"] is True
    assert data["comparison"] is not None
    assert data["comparison"]["mse"] > 0
    assert data["comparison"]["psnr"] is not None
    assert "dB" in data["comparison"]["psnr_display"]


# 6. API /api/stego/analyze dual upload dimension mismatch error
def test_api_analyze_dual_upload_mismatch_error():
    """Verify dual upload with mismatched dimensions returns HTTP 400."""
    orig_png = _create_test_png(50, 50)
    diff_png = _create_test_png(80, 80)

    res = client.post(
        "/api/stego/analyze",
        files={
            "image": ("diff.png", diff_png, "image/png"),
            "original_image": ("orig.png", orig_png, "image/png"),
        },
    )
    assert res.status_code == 400
    assert "dimensions do not match" in res.json()["detail"].lower()
