"""Comprehensive Pytest test suite for StegoVault LSB steganography engine."""

import io
import sys
from pathlib import Path
import pytest
from PIL import Image

# Ensure backend directory is in python path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.services.steganography import (
    calculate_capacity,
    encode_message,
    decode_message,
    has_payload,
    MAGIC_HEADER,
    HEADER_OVERHEAD_BYTES,
)
from app.core.exceptions import (
    StegoCapacityError,
    StegoPayloadError,
    StegoImageError,
)


@pytest.fixture
def sample_rgb_image():
    """Create a 100x100 RGB image for testing (capacity = (100*100*3)//8 - 12 = 3738 bytes)."""
    return Image.new("RGB", (100, 100), color=(30, 45, 60))


@pytest.fixture
def sample_rgba_image():
    """Create a 100x100 RGBA image with alpha transparency for testing."""
    return Image.new("RGBA", (100, 100), color=(50, 100, 150, 200))


@pytest.fixture
def small_image():
    """Create a tiny 6x6 RGB image (capacity = (36*3)//8 - 12 = 13 - 12 = 1 byte)."""
    return Image.new("RGB", (6, 6), color=(255, 255, 255))


# 1. Encode and decode a normal message
def test_encode_and_decode_normal_message(sample_rgb_image):
    """Test embedding and recovering a standard ASCII text message."""
    secret = "StegoVault::Academic-Cybersecurity-2026-Classified"
    
    assert not has_payload(sample_rgb_image)
    
    stego_img = encode_message(sample_rgb_image, secret)
    
    assert has_payload(stego_img)
    recovered = decode_message(stego_img)
    assert recovered == secret


# 2. Empty message
def test_encode_and_decode_empty_message(sample_rgb_image):
    """Test embedding and decoding an empty string."""
    empty_secret = ""
    stego_img = encode_message(sample_rgb_image, empty_secret)
    
    assert has_payload(stego_img)
    recovered = decode_message(stego_img)
    assert recovered == ""


# 3. Unicode message
def test_encode_and_decode_unicode_multilingual_emojis(sample_rgb_image):
    """Test embedding and decoding UTF-8 strings with emojis, Asian characters, Arabic, Greek, accents."""
    unicode_secret = "🔐 TopSecret: 密码 / رمز سري / Ασφάλεια / Déjà vu / 🚀🛡️💎"
    
    stego_img = encode_message(sample_rgb_image, unicode_secret)
    
    assert has_payload(stego_img)
    recovered = decode_message(stego_img)
    assert recovered == unicode_secret


# 4. Long message
def test_encode_and_decode_long_message(sample_rgb_image):
    """Test embedding and decoding a large paragraph message near capacity."""
    long_secret = "Confidential Report Section " * 80  # ~2240 bytes
    capacity = calculate_capacity(sample_rgb_image)
    assert len(long_secret.encode("utf-8")) <= capacity
    
    stego_img = encode_message(sample_rgb_image, long_secret)
    assert has_payload(stego_img)
    recovered = decode_message(stego_img)
    assert recovered == long_secret


# 5. Message larger than image capacity
def test_message_larger_than_capacity_raises_error(small_image):
    """Test that attempting to embed a message exceeding capacity raises StegoCapacityError."""
    capacity = calculate_capacity(small_image)  # 1 byte
    oversized_message = "This message is definitely longer than 1 byte"
    
    with pytest.raises(StegoCapacityError) as excinfo:
        encode_message(small_image, oversized_message)
    
    assert "Message is too large for this image" in str(excinfo.value)
    assert f"Available capacity: {capacity} bytes" in str(excinfo.value)


# 6. Invalid image / payload corruption handling
def test_corrupted_payload_length_header(sample_rgb_image):
    """Test that an image with corrupted payload length exceeding image capacity is rejected."""
    # First embed a message
    stego_img = encode_message(sample_rgb_image, "Secret")
    
    # Corrupt length bytes in raw buffer (bytes 8..11) to an impossible large value (e.g. 0xFFFFFFFF)
    raw = bytearray(stego_img.tobytes())
    # Set bits of length field to 1s (corrupt length)
    for bit_idx in range(8 * 8, 12 * 8):
        raw[bit_idx] = raw[bit_idx] | 1
    
    corrupted_img = Image.frombytes(stego_img.mode, stego_img.size, bytes(raw))
    
    assert not has_payload(corrupted_img)
    with pytest.raises(StegoPayloadError) as excinfo:
        decode_message(corrupted_img)
    assert "exceeds image capacity" in str(excinfo.value)


def test_corrupted_utf8_payload(sample_rgb_image):
    """Test that invalid UTF-8 bytes in the payload raise a clean StegoPayloadError."""
    # Manually craft a carrier with magic header, valid length 2, but invalid UTF-8 sequence (0xFF, 0xFF)
    invalid_utf8 = b"\xff\xff"
    import struct
    full_payload = MAGIC_HEADER + struct.pack(">I", len(invalid_utf8)) + invalid_utf8
    
    # Embed into buffer
    raw = bytearray(sample_rgb_image.tobytes())
    bits = []
    for byte in full_payload:
        for shift in range(7, -1, -1):
            bits.append((byte >> shift) & 1)
            
    for i, bit in enumerate(bits):
        raw[i] = (raw[i] & 0xFE) | bit
        
    corrupt_img = Image.frombytes(sample_rgb_image.mode, sample_rgb_image.size, bytes(raw))
    
    with pytest.raises(StegoPayloadError) as excinfo:
        decode_message(corrupt_img)
    assert "data could not be decoded as valid UTF-8 string" in str(excinfo.value)


# 7. Image without StegoVault payload
def test_image_without_payload(sample_rgb_image):
    """Test that an ordinary un-encoded image returns has_payload=False and raises StegoPayloadError on decode."""
    assert not has_payload(sample_rgb_image)
    
    with pytest.raises(StegoPayloadError) as excinfo:
        decode_message(sample_rgb_image)
    assert "No valid StegoVault payload found in image" in str(excinfo.value)


# 8. Multiple encode/decode operations & RGBA / PNG file serialization
def test_multiple_encode_decode_rgba_and_png_persistence(sample_rgba_image):
    """Test multiple encode/decode cycles and persistence across real PNG file encoding."""
    messages = [
        "First secret line",
        "Second secret line with symbols #$%^&*()",
        "Third secret line with Unicode: 🔒🛡️",
    ]
    
    for msg in messages:
        stego_img = encode_message(sample_rgba_image, msg)
        assert has_payload(stego_img)
        
        # Save to real PNG byte stream
        buffer = io.BytesIO()
        stego_img.save(buffer, format="PNG")
        buffer.seek(0)
        
        # Re-open from PNG bytes
        reloaded_img = Image.open(buffer)
        
        # Verify payload preserved
        assert has_payload(reloaded_img)
        recovered = decode_message(reloaded_img)
        assert recovered == msg


# 9. Verify decoded message exactly matches original message
def test_exact_message_matching(sample_rgb_image):
    """Verify byte-exact fidelity across special characters, newlines, and tabs."""
    complex_text = "Line 1\nLine 2\tTabbed\r\nSpecial: \x00\x01\x02 Nulls and \u2022 bullets!"
    stego_img = encode_message(sample_rgb_image, complex_text)
    recovered = decode_message(stego_img)
    assert recovered == complex_text
    assert len(recovered) == len(complex_text)


# 10. Verify original image is not mutated
def test_original_image_not_modified(sample_rgb_image):
    """Ensure the input image buffer is unmodified after encode_message."""
    original_bytes = sample_rgb_image.tobytes()
    _ = encode_message(sample_rgb_image, "Secret")
    assert sample_rgb_image.tobytes() == original_bytes


# 11. Test capacity calculations and boundary checks
def test_capacity_calculation_edge_cases():
    """Verify capacity math on various image dimensions."""
    # 2x2 RGB image: 4 pixels * 3 bits = 12 bits = 1 byte. Header needs 12 bytes -> Capacity 0.
    tiny = Image.new("RGB", (2, 2))
    assert calculate_capacity(tiny) == 0
    
    # 10x10 RGB image: 100 pixels * 3 bits = 300 bits = 37 bytes. 37 - 12 = 25 bytes.
    img10 = Image.new("RGB", (10, 10))
    assert calculate_capacity(img10) == 25
    
    # Grayscale conversion
    gray = Image.new("L", (10, 10))
    # When converted to RGB it has 100 pixels * 3 = 300 bits -> 25 bytes capacity
    assert calculate_capacity(gray) == 25


# 12. Incompatible types error handling
def test_invalid_input_types():
    """Test that passing non-image or non-string raises appropriate errors."""
    with pytest.raises(StegoImageError):
        calculate_capacity("not_an_image")  # type: ignore
        
    with pytest.raises(StegoImageError):
        encode_message("not_an_image", "text")  # type: ignore
        
    with pytest.raises(TypeError):
        img = Image.new("RGB", (50, 50))
        encode_message(img, 12345)  # type: ignore
