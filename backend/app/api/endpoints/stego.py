"""StegoVault Steganography and Encryption API Endpoints (Hardened).

Provides secure endpoints for carrier analysis, authenticated LSB encoding,
and authenticated LSB extraction with comprehensive validation, bounded
cryptographic concurrency, and zero-persistence privacy protection.
"""

import io
import logging
from typing import Optional, Tuple

from fastapi import APIRouter, Depends, File, Form, HTTPException, Request, UploadFile, status
from fastapi.responses import Response
from PIL import Image, UnidentifiedImageError
from sqlalchemy.orm import Session
from starlette.concurrency import run_in_threadpool

from app.api.deps import get_current_active_user
from app.core.concurrency import run_bounded_crypto
from app.core.config import settings
from app.core.database import get_db
from app.core.exceptions import (
    StegoCapacityError,
    StegoCryptoError,
    StegoDecryptionError,
    StegoImageError,
    StegoPayloadError,
)
from app.core.rate_limit import limiter
from app.models.user import User
from app.services.analysis import (
    calculate_advanced_metrics,
    calculate_fidelity_metrics,
    calculate_image_metrics,
)
from app.services.audit import AuditService
from app.services.encryption import encrypt_data
from app.services.steganography import (
    decode_message,
    encode_message,
    has_payload,
)

# Set Pillow Decompression Bomb protection limit
Image.MAX_IMAGE_PIXELS = settings.MAX_IMAGE_PIXELS

# Operational logger (configured to never log sensitive data)
logger = logging.getLogger("stegovault.api")

router = APIRouter(prefix="/stego", tags=["Steganography"])

# File magic bytes definitions
PNG_MAGIC = b"\x89PNG\r\n\x1a\n"
BMP_MAGIC = b"BM"
UPLOAD_CHUNK_SIZE = 64 * 1024  # 64 KiB streaming read chunks


def _verify_magic_bytes(content: bytes) -> str:
    """Verify that file content starts with real PNG or BMP magic signatures.

    Prevents file extension spoofing attacks (e.g. uploading an executable renamed to .png).
    """
    if content.startswith(PNG_MAGIC):
        return "PNG"
    if content.startswith(BMP_MAGIC):
        return "BMP"
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Invalid image or Unsupported image format. File header does not match PNG/BMP specification.",
    )


def _decode_and_validate_image_bytes(content: bytes, detected_format: str) -> Image.Image:
    """Validate image header metadata, format, and dimensions BEFORE decoding pixels."""
    Image.MAX_IMAGE_PIXELS = settings.MAX_IMAGE_PIXELS

    try:
        img_buffer = io.BytesIO(content)
        img = Image.open(img_buffer)
    except Image.DecompressionBombError as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image dimensions exceed safety limits (decompression bomb protection).",
        ) from err
    except (UnidentifiedImageError, OSError) as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Corrupted or malformed image data.",
        ) from err

    # Enforce format constraint prior to pixel allocation
    if img.format != detected_format or img.format not in settings.SUPPORTED_FORMATS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported format '{img.format}'. Only lossless PNG and BMP images are supported.",
        )

    # Enforce dimension & pixel count bounds BEFORE calling img.load()
    width, height = img.size
    if width <= 0 or height <= 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image dimensions.",
        )
    if width > settings.MAX_IMAGE_DIMENSION or height > settings.MAX_IMAGE_DIMENSION:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image dimensions ({width}x{height}px) exceed maximum allowable bounds of {settings.MAX_IMAGE_DIMENSION}px.",
        )
    if width * height > settings.MAX_IMAGE_PIXELS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image dimensions exceed safety limits (decompression bomb protection).",
        )

    # Safe to decode pixel buffer now that dimensions and format are verified
    try:
        img.load()
    except Image.DecompressionBombError as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Image dimensions exceed safety limits (decompression bomb protection).",
        ) from err
    except (UnidentifiedImageError, OSError) as err:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Corrupted or malformed image data.",
        ) from err

    return img


async def _read_and_validate_image(file: UploadFile) -> Tuple[Image.Image, bytes]:
    """Stream-read uploaded file with bounded memory, verify magic bytes, dimensions, and pixels.

    Returns:
        Tuple[Image.Image, bytes]: Loaded Pillow Image instance and raw image bytes.
    """
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No image file provided in upload request.",
        )

    # 1. Stream-read with strict bounded memory limit (never buffer an oversized file in RAM)
    max_bytes = settings.MAX_FILE_SIZE_BYTES
    buffer = bytearray()
    while True:
        chunk = await file.read(UPLOAD_CHUNK_SIZE)
        if not chunk:
            break
        if len(buffer) + len(chunk) > max_bytes:
            limit_label = (
                f"{max_bytes // (1024 * 1024)} MB"
                if max_bytes >= 1024 * 1024
                else f"{max_bytes} bytes"
            )
            raise HTTPException(
                status_code=status.HTTP_413_CONTENT_TOO_LARGE,
                detail=f"File size exceeds maximum allowable limit of {limit_label}.",
            )
        buffer.extend(chunk)

    if not buffer:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty (0 bytes).",
        )

    content = bytes(buffer)

    # 2. Verify actual binary magic bytes (anti-spoofing)
    detected_format = _verify_magic_bytes(content)

    # 3. Validate format, dimensions, and decode pixel buffer in worker thread
    img = await run_in_threadpool(_decode_and_validate_image_bytes, content, detected_format)

    return img, content


def _encrypt_embed_and_serialize(
    img: Image.Image, message: str, password: str
) -> Tuple[bytes, int]:
    """Perform Scrypt v2 + AES-256-GCM encryption, LSB embedding, and PNG serialization."""
    encrypted_bytes = encrypt_data(message, password)
    stego_img = encode_message(img, encrypted_bytes)
    output_buffer = io.BytesIO()
    stego_img.save(output_buffer, format="PNG")
    return output_buffer.getvalue(), len(encrypted_bytes)


def _extract_and_decrypt(img: Image.Image, password: str) -> str:
    """Verify StegoVault payload header, extract LSB bits, and decrypt (v1 or v2)."""
    if not has_payload(img):
        raise StegoPayloadError("NO_PAYLOAD")
    return decode_message(img, password=password)


def _run_analysis_sync(
    img: Image.Image,
    raw_len: int,
    orig_img: Optional[Image.Image] = None,
) -> dict:
    """Compute structural, statistical, and optional fidelity metrics off the event loop."""
    metrics = calculate_image_metrics(img, raw_len)
    metrics["advanced"] = calculate_advanced_metrics(img)
    comparison = None
    if orig_img is not None:
        comparison = calculate_fidelity_metrics(orig_img, img)
    metrics["comparison"] = comparison
    return metrics


@router.post(
    "/encode",
    summary="Encrypt and embed message into PNG image",
    response_class=Response,
    responses={
        200: {
            "content": {"image/png": {}},
            "description": "Returns generated stego PNG image containing encrypted payload.",
        },
        400: {"description": "Validation error, capacity exceeded, or invalid inputs."},
        413: {"description": "Uploaded image file too large."},
        503: {"description": "Cryptographic concurrency queue busy; retry shortly."},
    },
)
@limiter.limit(settings.RATE_LIMIT_ENCODE)
async def encode_stego(
    request: Request,
    image: UploadFile = File(..., description="Carrier PNG image file"),
    message: str = Form(..., description="Secret text message to encrypt and hide"),
    password: str = Form(..., description="Passphrase for AES-256-GCM encryption (minimum 12 characters)"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Secure Encode Workflow:
    1. Validate passphrase length (>= 12 chars), message size, and carrier image bounds.
    2. Encrypt plaintext with OWASP-aligned Scrypt v2 (N=2^17) + AES-256-GCM under bounded concurrency.
    3. Embed encrypted container into pixel LSBs off the asyncio event loop.
    4. Return generated stego PNG without saving to filesystem.
    """
    try:
        # Defensive Input Validation
        if not password or not password.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password cannot be empty. A passphrase is required for AES-256-GCM encryption.",
            )

        if len(password) < settings.MIN_ENCODE_PASSPHRASE_LENGTH:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Encryption passphrase must be at least "
                    f"{settings.MIN_ENCODE_PASSPHRASE_LENGTH} characters long."
                ),
            )

        if not message:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Secret message cannot be empty.",
            )

        msg_bytes = message.encode("utf-8")
        if len(msg_bytes) > settings.MAX_MESSAGE_BYTES:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Message size exceeds maximum allowable threshold of {settings.MAX_MESSAGE_BYTES // (1024 * 1024)} MB.",
            )

        img, _ = await _read_and_validate_image(image)

        # Encrypt, embed, and serialize under bounded concurrency semaphore in worker thread
        try:
            output_bytes, payload_size = await run_bounded_crypto(
                _encrypt_embed_and_serialize, img, message, password
            )
        except StegoCryptoError as err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cryptographic error: {str(err)}",
            ) from err
        except StegoCapacityError as err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(err),
            ) from err
        except StegoImageError as err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(err),
            ) from err
        except HTTPException:
            raise
        except Exception as err:
            logger.warning("Unexpected embedding failure: %s", type(err).__name__)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to embed hidden message into image.",
            ) from err

        logger.info("Successfully encoded and encrypted stego carrier in-memory.")

        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="ENCODE",
            status="SUCCESS",
            request=request,
            details={
                "image_width": img.width,
                "image_height": img.height,
                "payload_size_bytes": payload_size,
            },
        )

        return Response(
            content=output_bytes,
            media_type="image/png",
            headers={
                "Content-Disposition": "attachment; filename=stego.png",
                "Content-Type": "image/png",
            },
        )
    except HTTPException as e:
        detail_msg = e.detail if isinstance(e.detail, str) else "VALIDATION_ERROR"
        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="ENCODE",
            status="FAILURE",
            request=request,
            details={"reason": detail_msg},
        )
        raise
    except Exception:
        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="ENCODE",
            status="FAILURE",
            request=request,
            details={"reason": "UNEXPECTED_ERROR"},
        )
        raise


@router.post(
    "/decode",
    summary="Extract and decrypt message from stego PNG image",
    responses={
        200: {
            "description": "Successfully extracted and decrypted secret message.",
            "content": {
                "application/json": {
                    "example": {"success": True, "message": "Secret text message"}
                }
            },
        },
        400: {"description": "Wrong password, missing payload, or corrupted image data."},
        503: {"description": "Cryptographic concurrency queue busy; retry shortly."},
    },
)
@limiter.limit(settings.RATE_LIMIT_DECODE)
async def decode_stego(
    request: Request,
    image: UploadFile = File(..., description="Stego PNG image file"),
    password: str = Form(..., description="Passphrase for AES-256-GCM decryption"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Secure Decode Workflow (supports both v2 and legacy v1 payloads):
    1. Stream-read & validate uploaded PNG/BMP image in-memory.
    2. Check for StegoVault payload header and extract LSB bits.
    3. Decrypt using AES-256-GCM under bounded concurrency with constant-time tag verification.
    4. Return recovered original plaintext message.
    """
    try:
        if not password or not password.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password cannot be empty. A passphrase is required for decryption.",
            )

        img, _ = await _read_and_validate_image(image)

        try:
            plaintext = await run_bounded_crypto(_extract_and_decrypt, img, password)
        except StegoPayloadError as err:
            if str(err) == "NO_PAYLOAD":
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="No valid StegoVault payload detected in the provided image.",
                ) from err
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Corrupted or invalid payload structure: {str(err)}",
            ) from err
        except StegoDecryptionError as err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Decryption failed: incorrect password or corrupted/tampered payload.",
            ) from err
        except StegoCryptoError as err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Corrupted or invalid payload structure: {str(err)}",
            ) from err
        except HTTPException:
            raise
        except Exception as err:
            logger.warning("Unexpected extraction failure: %s", type(err).__name__)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Failed to extract hidden message from image.",
            ) from err

        logger.info("Successfully extracted and authenticated payload in-memory.")

        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="DECODE",
            status="SUCCESS",
            request=request,
            details={
                "image_width": img.width,
                "image_height": img.height,
            },
        )

        return {
            "success": True,
            "message": plaintext,
        }
    except HTTPException as e:
        detail_msg = e.detail if isinstance(e.detail, str) else "VALIDATION_ERROR"
        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="DECODE",
            status="FAILURE",
            request=request,
            details={"reason": detail_msg},
        )
        raise
    except Exception:
        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="DECODE",
            status="FAILURE",
            request=request,
            details={"reason": "UNEXPECTED_ERROR"},
        )
        raise


@router.post(
    "/analyze",
    summary="Inspect carrier image metadata, payload presence, and optional fidelity metrics",
    responses={
        200: {
            "description": "Image metadata, steganography capacity, advanced statistics, and optional MSE/PSNR comparison.",
        }
    },
)
@limiter.limit(settings.RATE_LIMIT_ANALYZE)
async def analyze_image(
    request: Request,
    image: UploadFile = File(..., description="Carrier or stego image to analyze"),
    original_image: Optional[UploadFile] = File(
        None, description="Optional original cover image for MSE/PSNR comparison"
    ),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db),
):
    """Inspect carrier properties safely without modifying or persisting image.
    If an optional original image is provided, computes MSE and PSNR fidelity metrics.
    """
    try:
        img, raw_bytes = await _read_and_validate_image(image)
        orig_img = None
        if original_image and original_image.filename:
            orig_img, _ = await _read_and_validate_image(original_image)

        try:
            metrics = await run_in_threadpool(_run_analysis_sync, img, len(raw_bytes), orig_img)
        except StegoImageError as err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Comparison failed: {str(err)}",
            ) from err

        details = {
            "image_width": metrics["width"],
            "image_height": metrics["height"],
            "file_size": metrics["file_size"],
            "has_stego_payload": metrics["has_stego_payload"],
        }
        comparison = metrics.get("comparison")
        if comparison:
            details["psnr"] = comparison["psnr"]
            details["mse"] = comparison["mse"]

        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="ANALYZE",
            status="SUCCESS",
            request=request,
            details=details,
        )

        return metrics
    except HTTPException as e:
        detail_msg = e.detail if isinstance(e.detail, str) else "VALIDATION_ERROR"
        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="ANALYZE",
            status="FAILURE",
            request=request,
            details={"reason": detail_msg},
        )
        raise
    except Exception:
        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="ANALYZE",
            status="FAILURE",
            request=request,
            details={"reason": "UNEXPECTED_ERROR"},
        )
        raise
