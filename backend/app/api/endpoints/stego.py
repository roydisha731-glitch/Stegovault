"""StegoVault Steganography and Encryption API Endpoints (Hardened).

Provides secure endpoints for carrier analysis, authenticated LSB encoding,
and authenticated LSB extraction with comprehensive validation and privacy protection.
"""

import io
import logging
from typing import Optional, Tuple, Union
from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import Response
from PIL import Image, UnidentifiedImageError

from app.api.deps import get_current_active_user
from app.core.config import settings
from app.models.user import User
from app.core.exceptions import (
    StegoCapacityError,
    StegoCryptoError,
    StegoDecryptionError,
    StegoImageError,
    StegoPayloadError,
)
from app.services.encryption import encrypt_data
from app.services.steganography import (
    calculate_capacity,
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


async def _read_and_validate_image(file: UploadFile) -> Tuple[Image.Image, bytes]:
    """Read uploaded file strictly into volatile memory, validate magic bytes, format, dimensions, and size.
    
    Returns:
        Tuple[Image.Image, bytes]: Loaded Pillow Image instance and raw image bytes.
    """
    if not file or not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No image file provided in upload request.",
        )

    # Read content into volatile memory buffer
    content = await file.read()
    if not content:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty (0 bytes).",
        )

    # 1. Enforce strict file size limit
    if len(content) > settings.MAX_FILE_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_413_CONTENT_TOO_LARGE,
            detail=f"File size ({len(content)} bytes) exceeds maximum allowable limit of {settings.MAX_FILE_SIZE_BYTES // (1024 * 1024)} MB.",
        )

    # 2. Verify actual binary magic bytes (anti-spoofing)
    detected_format = _verify_magic_bytes(content)

    # 3. Parse with Pillow and enforce decompression bomb protection
    try:
        img_buffer = io.BytesIO(content)
        img = Image.open(img_buffer)
        img.load()  # Force decode pixel buffer into memory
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

    # 4. Enforce format constraint
    if img.format != detected_format or img.format not in settings.SUPPORTED_FORMATS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported format '{img.format}'. Only lossless PNG and BMP images are supported.",
        )

    # 5. Enforce dimension bounds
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

    return img, content


from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status, Request
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.config import settings
from app.core.rate_limit import limiter
from app.services.audit import AuditService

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
    },
)
@limiter.limit(settings.RATE_LIMIT_ENCODE)
async def encode_stego(
    request: Request,
    image: UploadFile = File(..., description="Carrier PNG image file"),
    message: str = Form(..., description="Secret text message to encrypt and hide"),
    password: str = Form(..., description="Passphrase for AES-256-GCM encryption"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Secure Encode Workflow:
    1. Validate image format, size, dimensions & magic bytes in-memory.
    2. Validate message length and passphrase presence.
    3. Encrypt plaintext message with Scrypt KDF + AES-256-GCM (random 16B salt + 12B nonce).
    4. Embed encrypted container into pixel LSBs.
    5. Return generated stego PNG without saving to filesystem.
    """
    try:
        # Defensive Input Validation
        if not password or not password.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password cannot be empty. A passphrase is required for AES-256-GCM encryption.",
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

        # 1. Encrypt message using AES-256-GCM
        try:
            encrypted_bytes = encrypt_data(message, password)
        except StegoCryptoError as err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Cryptographic error: {str(err)}",
            ) from err

        # 2. Embed encrypted payload using LSB
        try:
            stego_img = encode_message(img, encrypted_bytes)
        except StegoCapacityError as err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=str(err),
            ) from err
        except (StegoImageError, Exception) as err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Embedding error: {str(err)}",
            ) from err

        # 3. Export to PNG volatile byte stream
        output_buffer = io.BytesIO()
        stego_img.save(output_buffer, format="PNG")
        output_bytes = output_buffer.getvalue()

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
                "payload_size_bytes": len(encrypted_bytes)
            }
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
            details={"reason": detail_msg}
        )
        raise
    except Exception as e:
        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="ENCODE",
            status="FAILURE",
            request=request,
            details={"reason": "UNEXPECTED_ERROR"}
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
    },
)
@limiter.limit(settings.RATE_LIMIT_DECODE)
async def decode_stego(
    request: Request,
    image: UploadFile = File(..., description="Stego PNG image file"),
    password: str = Form(..., description="Passphrase for AES-256-GCM decryption"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Secure Decode Workflow:
    1. Read & validate uploaded PNG image in-memory.
    2. Check for presence of StegoVault payload header.
    3. Extract payload bytes and decrypt using AES-256-GCM with constant-time tag verification.
    4. Return recovered original plaintext message.
    """
    try:
        if not password or not password.strip():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Password cannot be empty. A passphrase is required for decryption.",
            )

        img, _ = await _read_and_validate_image(image)

        # Check for StegoVault payload
        if not has_payload(img):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No valid StegoVault payload detected in the provided image.",
            )

        # Extract & decrypt payload
        try:
            plaintext = decode_message(img, password=password)
        except StegoDecryptionError:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Decryption failed: incorrect password or corrupted/tampered payload.",
            )
        except StegoPayloadError as err:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Corrupted or invalid payload structure: {str(err)}",
            ) from err
        except Exception as err:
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
                "image_height": img.height
            }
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
            details={"reason": detail_msg}
        )
        raise
    except Exception as e:
        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="DECODE",
            status="FAILURE",
            request=request,
            details={"reason": "UNEXPECTED_ERROR"}
        )
        raise


from app.services.analysis import (
    calculate_image_metrics,
    calculate_advanced_metrics,
    calculate_fidelity_metrics,
)

@router.post(
    "/analyze",
    summary="Inspect carrier image metadata, payload presence, and optional fidelity metrics",
    responses={
        200: {
            "description": "Image metadata, steganography capacity, advanced statistics, and optional MSE/PSNR comparison.",
            "content": {
                "application/json": {
                    "example": {
                        "width": 800,
                        "height": 600,
                        "mode": "RGB",
                        "format": "PNG",
                        "file_size": 245120,
                        "capacity_bytes": 179988,
                        "has_stego_payload": True,
                        "advanced": {
                            "entropy": 7.95,
                            "chi_square": 150.2,
                            "chi_square_interpretation": "...",
                            "suspicion_indicator": "LOW INDICATION",
                            "lsb": {},
                            "histogram": {}
                        },
                        "comparison": {
                            "mse": 0.333333,
                            "psnr": 52.9,
                            "psnr_display": "52.9 dB",
                            "identical": False,
                            "interpretation": "Excellent visual fidelity (PSNR >= 45 dB)."
                        }
                    }
                }
            },
        }
    },
)
@limiter.limit(settings.RATE_LIMIT_ANALYZE)
async def analyze_image(
    request: Request,
    image: UploadFile = File(..., description="Carrier or stego image to analyze"),
    original_image: Optional[UploadFile] = File(None, description="Optional original cover image for MSE/PSNR comparison"),
    current_user: User = Depends(get_current_active_user),
    db: Session = Depends(get_db)
):
    """Inspect carrier properties safely without modifying or persisting image.
    If an optional original image is provided, computes MSE and PSNR fidelity metrics.
    """
    try:
        img, raw_bytes = await _read_and_validate_image(image)
        metrics = calculate_image_metrics(img, len(raw_bytes))
        advanced_metrics = calculate_advanced_metrics(img)
        
        metrics["advanced"] = advanced_metrics

        comparison = None
        if original_image and original_image.filename:
            orig_img, _ = await _read_and_validate_image(original_image)
            try:
                comparison = calculate_fidelity_metrics(orig_img, img)
            except StegoImageError as err:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Comparison failed: {str(err)}",
                ) from err

        metrics["comparison"] = comparison
        
        details = {
            "image_width": metrics["width"],
            "image_height": metrics["height"],
            "file_size": metrics["file_size"],
            "has_stego_payload": metrics["has_stego_payload"]
        }
        if comparison:
            details["psnr"] = comparison["psnr"]
            details["mse"] = comparison["mse"]
            
        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="ANALYZE",
            status="SUCCESS",
            request=request,
            details=details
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
            details={"reason": detail_msg}
        )
        raise
    except Exception as e:
        AuditService.log_action(
            db=db,
            user_id=current_user.id,
            action="ANALYZE",
            status="FAILURE",
            request=request,
            details={"reason": "UNEXPECTED_ERROR"}
        )
        raise

