"""StegoVault Image Analysis & Fidelity Metrics Service.

Computes structural metrics, payload capacity, carrier presence, and
image fidelity metrics (Mean Squared Error & Peak Signal-to-Noise Ratio).
"""

import math
from typing import Dict, Optional, Tuple, Union
from PIL import Image, ImageChops, ImageStat

from app.core.exceptions import StegoImageError
from app.services.steganography import calculate_capacity, has_payload


def calculate_image_metrics(image: Image.Image, file_size_bytes: int) -> Dict[str, Union[int, str, bool]]:
    """Extract structural metrics and steganographic capacity from an image.
    
    Args:
        image: PIL Image instance.
        file_size_bytes: Size of the raw file in bytes.
        
    Returns:
        dict: Image metadata, capacity, and payload presence.
    """
    if not isinstance(image, Image.Image):
        raise StegoImageError("Expected a PIL Image instance.")

    width, height = image.size
    capacity = calculate_capacity(image)
    payload_present = has_payload(image)

    return {
        "width": width,
        "height": height,
        "mode": image.mode,
        "format": image.format or "PNG",
        "file_size": file_size_bytes,
        "capacity_bytes": capacity,
        "has_stego_payload": payload_present,
    }


def calculate_advanced_metrics(image: Image.Image) -> Dict:
    """Compute advanced steganalysis statistical indicators."""
    img = image.convert("RGB")
    hist = img.histogram()
    
    # 1. Entropy
    entropy = img.entropy()
    
    # 2. LSB Plane Statistics
    lsb_img = img.point(lambda x: x & 1)
    lsb_hist = lsb_img.histogram()
    
    zeros = lsb_hist[0] + lsb_hist[256] + lsb_hist[512]
    ones = lsb_hist[1] + lsb_hist[257] + lsb_hist[513]
    total_lsb = zeros + ones
    
    zero_percentage = (zeros / total_lsb * 100) if total_lsb > 0 else 0
    one_percentage = (ones / total_lsb * 100) if total_lsb > 0 else 0
    
    # 3. Chi-Square Statistic
    # Evaluates the frequency of adjacent pixel values (2i, 2i+1)
    chi_square = 0.0
    valid_pairs = 0
    for channel_offset in (0, 256, 512):
        for i in range(0, 256, 2):
            x = hist[channel_offset + i]
            y = hist[channel_offset + i + 1]
            z = (x + y) / 2.0
            if z > 0:
                chi_square += ((x - z) ** 2) / z
                valid_pairs += 1
                
    if valid_pairs == 0:
        chi_interpretation = "Insufficient data for analysis."
        suspicion = "LOW INDICATION"
    else:
        ratio = chi_square / valid_pairs
        if ratio < 1.5:
            chi_interpretation = "Statistically unusual distribution (pairs are nearly equal). May warrant investigation."
            suspicion = "HIGHER INDICATION"
        elif ratio < 3.0:
            chi_interpretation = "Some statistical characteristics differ from expected natural distributions."
            suspicion = "MODERATE INDICATION"
        else:
            chi_interpretation = "The measured statistics do not show strong evidence of an unusual LSB distribution."
            suspicion = "LOW INDICATION"
            
    return {
        "entropy": round(entropy, 4),
        "chi_square": round(chi_square, 2),
        "chi_square_interpretation": chi_interpretation,
        "suspicion_indicator": suspicion,
        "lsb": {
            "zeros": zeros,
            "ones": ones,
            "zero_percentage": round(zero_percentage, 2),
            "one_percentage": round(one_percentage, 2)
        },
        "histogram": {
            "r": hist[0:256],
            "g": hist[256:512],
            "b": hist[512:768]
        }
    }


def calculate_fidelity_metrics(
    original_image: Image.Image, 
    stego_image: Image.Image
) -> Dict[str, Union[float, str, bool]]:
    """Compute Mean Squared Error (MSE) and Peak Signal-to-Noise Ratio (PSNR)
    between an original cover image and an embedded stego image.
    
    Mathematical Definitions:
    - MSE = (1 / (M * N * C)) * sum((I_orig - I_stego)^2)
    - PSNR = 10 * log10(MAX^2 / MSE) = 20 * log10(255 / sqrt(MSE))
    
    Interpretation:
    - PSNR > 50 dB: Alterations are virtually undetectable to the human eye.
    - PSNR 35-50 dB: High fidelity, typical for LSB embedding.
    - PSNR < 30 dB: Significant distortion, visible degradation.
    
    Notice:
    High PSNR/low MSE indicates visual imperceptibility to human sight.
    It does NOT prove immunity against advanced statistical steganalysis
    (e.g., sample pair analysis or machine learning classifiers).
    """
    if not isinstance(original_image, Image.Image) or not isinstance(stego_image, Image.Image):
        raise StegoImageError("Both inputs must be valid PIL Image instances.")

    # Validate dimension match
    if original_image.size != stego_image.size:
        raise StegoImageError(
            f"Image dimensions do not match for comparison: "
            f"Original is {original_image.size[0]}x{original_image.size[1]}px, "
            f"Stego is {stego_image.size[0]}x{stego_image.size[1]}px."
        )

    # Normalize modes to RGB or RGBA for consistent channel comparison
    img1 = original_image.convert("RGB")
    img2 = stego_image.convert("RGB")
    width, height = img1.size

    # Fast C-level difference calculation using Pillow ImageChops & ImageStat
    diff = ImageChops.difference(img1, img2)
    stat = ImageStat.Stat(diff)

    # stat.sum2 contains the sum of squared pixel differences for each channel [R, G, B]
    total_squared_diff = sum(stat.sum2)
    num_samples = width * height * len(stat.sum2)  # 3 channels

    mse = total_squared_diff / float(num_samples)

    if mse == 0.0:
        psnr_val = None  # Mathematically infinite
        psnr_display = "Infinity (Identical)"
        interpretation = "Images are identical down to the bit level. No modifications detected."
        identical = True
    else:
        psnr_calc = 10.0 * math.log10((255.0 ** 2) / mse)
        psnr_val = round(psnr_calc, 2)
        psnr_display = f"{psnr_val} dB"
        identical = False

        if psnr_calc >= 60.0:
            interpretation = "Imperceptible difference (PSNR >= 60 dB). Visual distortion is practically zero."
        elif psnr_calc >= 45.0:
            interpretation = "Excellent visual fidelity (PSNR >= 45 dB). Typical of low-order LSB steganography."
        elif psnr_calc >= 35.0:
            interpretation = "Acceptable fidelity (PSNR 35-45 dB). Subtle artifacts may appear in smooth gradients."
        else:
            interpretation = "Noticeable distortion (PSNR < 35 dB). Heavy payload or substantial pixel alterations."

    return {
        "mse": round(mse, 6),
        "psnr": psnr_val,
        "psnr_display": psnr_display,
        "identical": identical,
        "interpretation": interpretation,
    }
