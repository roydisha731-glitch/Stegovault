"""StegoVault Core Steganography Service.

This module provides Least Significant Bit (LSB) image steganography functions
for lossless image formats (PNG/BMP), supporting RGB and RGBA color modes,
with optional AES-256-GCM encryption.

Payload Structure:
┌─────────────────────────┬────────────────────────┬────────────────────────┐
│  Magic Header (8 bytes) │ Payload Length (4 B)   │  Payload Bytes (N B)   │
│  b"STEGOV01"            │ Big-endian uint32 (>I) │  Plaintext or SVCR Enc │
└─────────────────────────┴────────────────────────┴────────────────────────┘
"""

import struct
from typing import Optional, Tuple, Union
from PIL import Image

from app.core.exceptions import (
    StegoCapacityError,
    StegoPayloadError,
    StegoImageError,
    StegoDecryptionError,
)
from app.services.encryption import (
    encrypt_data,
    decrypt_data,
    is_encrypted_payload,
)

# 8-byte magic header identifying a valid StegoVault carrier
MAGIC_HEADER = b"STEGOV01"
MAGIC_HEADER_LEN = len(MAGIC_HEADER)  # 8 bytes
LENGTH_FIELD_LEN = 4  # 4-byte unsigned integer (struct format '>I')
HEADER_OVERHEAD_BYTES = MAGIC_HEADER_LEN + LENGTH_FIELD_LEN  # 12 bytes (96 bits)


def _prepare_image(image: Image.Image) -> Tuple[Image.Image, str]:
    """Validate and prepare image for LSB manipulation.
    
    Returns a copy of the image converted to RGB or RGBA mode.
    The original image object is never mutated.
    """
    if not isinstance(image, Image.Image):
        raise StegoImageError("Invalid image: expected a PIL.Image.Image instance.")

    # Preserve alpha transparency if image is already RGBA or has transparency info
    if image.mode in ("RGBA", "LA") or (image.mode == "P" and "transparency" in image.info):
        converted = image.convert("RGBA")
        mode = "RGBA"
    elif image.mode in ("RGB", "L", "P", "CMYK", "1"):
        converted = image.convert("RGB")
        mode = "RGB"
    else:
        try:
            converted = image.convert("RGB")
            mode = "RGB"
        except Exception as err:
            raise StegoImageError(f"Unsupported image mode '{image.mode}': {err}") from err

    return converted, mode


def _get_usable_bits_count(width: int, height: int) -> int:
    """Calculate the total number of usable color channel bits (R, G, B channels).
    
    Alpha channel (in RGBA) is preserved to prevent visual transparency distortion.
    """
    return width * height * 3


def calculate_capacity(image: Image.Image) -> int:
    """Calculate the maximum embeddable payload capacity in bytes for a given image.
    
    Usable capacity = (total_usable_color_channel_bits // 8) - header_overhead_bytes
    
    Args:
        image: PIL Image instance.
        
    Returns:
        int: Maximum number of payload bytes that can be hidden.
    """
    if not isinstance(image, Image.Image):
        raise StegoImageError("Invalid image: expected a PIL.Image.Image instance.")

    width, height = image.size
    total_usable_bits = _get_usable_bits_count(width, height)
    total_raw_bytes = total_usable_bits // 8

    usable_capacity = total_raw_bytes - HEADER_OVERHEAD_BYTES
    return max(0, usable_capacity)


def _bytes_to_bits(data: bytes) -> list[int]:
    """Convert a bytes object into a list of individual bits (MSB first)."""
    bits = []
    for byte in data:
        for shift in range(7, -1, -1):
            bits.append((byte >> shift) & 1)
    return bits


def _bits_to_bytes(bits: list[int]) -> bytes:
    """Pack a list of bits (multiples of 8, MSB first) into bytes."""
    byte_vals = []
    for i in range(0, len(bits), 8):
        byte_chunk = bits[i:i + 8]
        val = 0
        for bit in byte_chunk:
            val = (val << 1) | bit
        byte_vals.append(val)
    return bytes(byte_vals)


def encode_message(
    image: Image.Image, 
    message: Union[str, bytes], 
    password: Optional[str] = None
) -> Image.Image:
    """Embed a text message into the image using LSB steganography with optional AES-256-GCM encryption.
    
    Args:
        image: Source PIL Image (PNG/BMP compatible).
        message: Secret text message or raw bytes to embed.
        password: Optional passphrase to encrypt the payload with AES-256-GCM before embedding.
        
    Returns:
        PIL.Image.Image: A new image instance with the payload embedded in the LSBs.
        
    Raises:
        StegoCapacityError: If the message payload exceeds available image capacity.
        StegoImageError: If the image is invalid.
        StegoCryptoError: If encryption fails.
    """
    if not isinstance(message, (str, bytes, bytearray)):
        raise TypeError("Message must be a string or bytes.")

    # Encrypt payload if password is provided
    if password:
        payload_bytes = encrypt_data(message, password)
    elif isinstance(message, str):
        payload_bytes = message.encode("utf-8")
    else:
        payload_bytes = bytes(message)

    prepared_img, mode = _prepare_image(image)
    width, height = prepared_img.size
    payload_len = len(payload_bytes)

    # Calculate required and available capacity
    available_capacity = calculate_capacity(prepared_img)
    if payload_len > available_capacity:
        raise StegoCapacityError(
            f"Message is too large for this image. "
            f"Required: {payload_len} bytes (+ {HEADER_OVERHEAD_BYTES} bytes overhead), "
            f"Available capacity: {available_capacity} bytes."
        )

    # Build raw StegoVault payload: MAGIC_HEADER + LENGTH (uint32) + PAYLOAD_BYTES
    length_bytes = struct.pack(">I", payload_len)
    full_payload = MAGIC_HEADER + length_bytes + payload_bytes

    # Convert full payload to bit stream
    payload_bits = _bytes_to_bits(full_payload)

    # Extract pixel raw bytes buffer
    raw_buffer = bytearray(prepared_img.tobytes())

    # LSB Embedding:
    # Modify LSB of RGB channels (skipping Alpha channel in RGBA mode)
    if mode == "RGB":
        for bit_idx, bit_val in enumerate(payload_bits):
            raw_buffer[bit_idx] = (raw_buffer[bit_idx] & 0xFE) | bit_val
    elif mode == "RGBA":
        for bit_idx, bit_val in enumerate(payload_bits):
            pixel_idx = bit_idx // 3
            channel_offset = bit_idx % 3  # 0: R, 1: G, 2: B (skip 3: A)
            buffer_pos = (pixel_idx * 4) + channel_offset
            raw_buffer[buffer_pos] = (raw_buffer[buffer_pos] & 0xFE) | bit_val

    # Construct and return modified image
    return Image.frombytes(mode, (width, height), bytes(raw_buffer))


def _extract_bits(raw_buffer: bytearray, mode: str, bit_count: int, start_bit: int = 0) -> list[int]:
    """Extract a specified number of bits from the RGB channels' LSBs starting at start_bit."""
    extracted_bits = []
    if mode == "RGB":
        for i in range(start_bit, start_bit + bit_count):
            extracted_bits.append(raw_buffer[i] & 1)
    elif mode == "RGBA":
        for i in range(start_bit, start_bit + bit_count):
            pixel_idx = i // 3
            channel_offset = i % 3  # R, G, B
            buffer_pos = (pixel_idx * 4) + channel_offset
            extracted_bits.append(raw_buffer[buffer_pos] & 1)
    return extracted_bits


def has_payload(image: Image.Image) -> bool:
    """Check whether an image contains a valid StegoVault steganographic payload.
    
    Verifies the magic header and validates that the declared payload length
    is consistent with the image's physical capacity.
    
    Args:
        image: PIL Image to inspect.
        
    Returns:
        bool: True if a valid StegoVault payload is detected, False otherwise.
    """
    try:
        prepared_img, mode = _prepare_image(image)
    except StegoImageError:
        return False

    width, height = prepared_img.size
    total_usable_bits = _get_usable_bits_count(width, height)
    header_bits_needed = HEADER_OVERHEAD_BYTES * 8

    # Image must be large enough to contain at least the 12-byte header
    if total_usable_bits < header_bits_needed:
        return False

    raw_buffer = bytearray(prepared_img.tobytes())

    # Extract magic header (8 bytes = 64 bits)
    magic_bits = _extract_bits(raw_buffer, mode, MAGIC_HEADER_LEN * 8, start_bit=0)
    magic_extracted = _bits_to_bytes(magic_bits)
    if magic_extracted != MAGIC_HEADER:
        return False

    # Extract length field (4 bytes = 32 bits)
    len_bits = _extract_bits(
        raw_buffer, 
        mode, 
        LENGTH_FIELD_LEN * 8, 
        start_bit=MAGIC_HEADER_LEN * 8
    )
    len_bytes = _bits_to_bytes(len_bits)
    (payload_length,) = struct.unpack(">I", len_bytes)

    # Check that payload length does not exceed maximum image capacity
    max_capacity = calculate_capacity(prepared_img)
    if payload_length > max_capacity:
        return False

    return True


def decode_message(image: Image.Image, password: Optional[str] = None) -> str:
    """Extract and decode a hidden StegoVault message from an image, with optional AES-256-GCM decryption.
    
    Args:
        image: PIL Image containing a StegoVault payload.
        password: Optional passphrase to decrypt the payload if encrypted.
        
    Returns:
        str: Decoded UTF-8 secret message.
        
    Raises:
        StegoPayloadError: If magic header is missing, length is invalid, or payload is corrupt.
        StegoDecryptionError: If the payload is encrypted and password is wrong or missing.
        StegoImageError: If the image cannot be processed.
    """
    prepared_img, mode = _prepare_image(image)
    width, height = prepared_img.size
    total_usable_bits = _get_usable_bits_count(width, height)
    header_bits_needed = HEADER_OVERHEAD_BYTES * 8

    if total_usable_bits < header_bits_needed:
        raise StegoPayloadError(
            "Image is too small to contain a StegoVault payload header."
        )

    raw_buffer = bytearray(prepared_img.tobytes())

    # 1. Extract and verify magic header (8 bytes)
    magic_bits = _extract_bits(raw_buffer, mode, MAGIC_HEADER_LEN * 8, start_bit=0)
    magic_extracted = _bits_to_bytes(magic_bits)
    if magic_extracted != MAGIC_HEADER:
        raise StegoPayloadError(
            "No valid StegoVault payload found in image (magic header mismatch)."
        )

    # 2. Extract payload length (4 bytes)
    len_bits = _extract_bits(
        raw_buffer, 
        mode, 
        LENGTH_FIELD_LEN * 8, 
        start_bit=MAGIC_HEADER_LEN * 8
    )
    len_bytes = _bits_to_bytes(len_bits)
    (payload_length,) = struct.unpack(">I", len_bytes)

    # Validate declared payload length against physical capacity
    max_capacity = calculate_capacity(prepared_img)
    if payload_length > max_capacity:
        raise StegoPayloadError(
            f"Corrupted StegoVault payload: declared length ({payload_length} bytes) "
            f"exceeds image capacity ({max_capacity} bytes)."
        )

    # 3. Extract exact payload bytes
    if payload_length == 0:
        return ""

    payload_bits_count = payload_length * 8
    payload_bits = _extract_bits(
        raw_buffer,
        mode,
        payload_bits_count,
        start_bit=HEADER_OVERHEAD_BYTES * 8,
    )
    payload_bytes = _bits_to_bytes(payload_bits)

    # 4. Decryption / UTF-8 Decoding
    if password:
        # User supplied a password: perform decryption
        return decrypt_data(payload_bytes, password)

    # If payload is encrypted but no password was provided
    if is_encrypted_payload(payload_bytes):
        raise StegoDecryptionError(
            "This payload is encrypted with AES-256-GCM. A password is required for decryption."
        )

    # Decode unencrypted payload as UTF-8
    try:
        return payload_bytes.decode("utf-8")
    except UnicodeDecodeError as err:
        raise StegoPayloadError(
            f"Corrupted payload: data could not be decoded as valid UTF-8 string: {err}"
        ) from err
