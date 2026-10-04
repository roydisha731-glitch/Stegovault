# StegoVault Testing & Verification Strategy

This document details the test suites, verification methodologies, and security testing protocols implemented for the StegoVault platform.

---

## 1. Test Architecture Overview

The test framework is powered by **Pytest** and **HTTPX / FastAPI TestClient**, organized into five specialized modules:

```text
tests/
├── test_health.py        # Health check & root API routing verification (2 tests)
├── test_steganography.py # Core LSB bit-plane algorithms & boundary checks (13 tests)
├── test_encryption.py    # AES-256-GCM, Scrypt KDF & tamper resistance (14 tests)
├── test_api.py           # REST endpoints, multi-part handling & schemas (12 tests)
├── test_analysis.py      # Structural analytics, MSE & PSNR calculations (6 tests)
└── test_security.py      # Denial-of-service, bombs, spoofing & sanitization (7 tests)
Total: 54 Automated Tests
```

---

## 2. Test Suites Breakdown

### 2.1 Steganography Suite (`test_steganography.py`)
- Normal ASCII string embedding & extraction.
- Empty string payload handling.
- Multi-lingual Unicode, complex symbols, and emoji preservation.
- Paragraph payloads approaching maximum capacity.
- `StegoCapacityError` triggers when payload exceeds capacity.
- Malformed magic header detection and rejection.
- Corrupted length header bounds verification.
- Rejection of invalid UTF-8 byte streams.
- `has_payload()` accuracy against untouched and stego carriers.
- RGBA mode alpha preservation across serialization cycles.
- Verification that original PIL image objects are never mutated in-place.

### 2.2 Cryptography Suite (`test_encryption.py`)
- Scrypt key derivation determinism and 32-byte length verification.
- Salt and password uniqueness (different salts produce distinct keys).
- Empty password rejection.
- Standard message encryption and authenticated decryption.
- Nonce and salt freshness: encrypting identical text twice generates distinct ciphertexts.
- Authentication tag verification: single bit ciphertext tampering raises `StegoDecryptionError`.
- Nonce tampering detection.
- Wrong password rejection without leaking plaintext fragments.
- End-to-end pipeline: Plaintext $\to$ AES-GCM $\to$ LSB $\to$ Extract $\to$ Decrypt.

### 2.3 API Integration Suite (`test_api.py`)
- `GET /api/health` returns HTTP 200 `{"status": "ok"}`.
- `POST /api/stego/encode` returns valid `image/png` stream with `Content-Disposition`.
- `POST /api/stego/decode` extracts plaintext JSON from encoded stego carrier.
- Roundtrip encoding/decoding with Unicode and emoji passphrases.
- Wrong password returns HTTP 400 with sanitized error detail.
- Oversized message returns HTTP 400 with capacity metrics.
- Missing required fields returns HTTP 422.
- Unsupported formats (JPEG) return HTTP 400.
- `POST /api/stego/analyze` returns dimensions, capacity, and carrier detection flags.

### 2.4 Analysis Suite (`test_analysis.py`)
- Structural metric extraction (width, height, mode, format, capacity).
- Identical cover comparison returns $\text{MSE} = 0.0$ and $\text{PSNR} = \text{Infinity}$.
- Stego vs. cover comparison returns $\text{MSE} > 0$ and $\text{PSNR} > 50\text{ dB}$.
- Mismatched dimension comparison returns HTTP 400.

### 2.5 Security Hardening Suite (`test_security.py`)
- Oversized file upload (> 15 MB) returns HTTP 413.
- File extension spoofing (executable renamed to `.png`) rejected by magic bytes.
- Dimension limits (exceeding `MAX_IMAGE_DIMENSION`) return HTTP 400.
- Empty/whitespace message rejected with clean error.
- Empty passphrase rejected with clean error.
- Bit-flipped stego image aborts safely without stack traces.
- Stack trace, filesystem path, and line number sanitization verified.

---

## 3. How to Execute Tests

### 3.1 Backend Test Execution
From the project root:
```bash
python -m pytest tests/ -v
```

Or from the backend directory:
```bash
cd backend
python -m pytest tests/ -v
```

### 3.2 Frontend Build & Lint Verification
From the frontend directory:
```bash
cd frontend
npm run build
```

---

## 4. Test Summary Output

```text
============================= test session starts =============================
platform win32 -- Python 3.14.3, pytest-9.1.1
rootdir: C:\Users\hp\image stegnography(intro to cyber)\stegovault
collected 54 items

tests/test_analysis.py::test_calculate_image_metrics PASSED              [  1%]
tests/test_analysis.py::test_calculate_fidelity_identical_images PASSED  [  3%]
tests/test_analysis.py::test_calculate_fidelity_stego_vs_original PASSED [  5%]
tests/test_analysis.py::test_calculate_fidelity_dimension_mismatch PASSED [  7%]
tests/test_analysis.py::test_api_analyze_dual_upload_comparison PASSED   [  9%]
tests/test_analysis.py::test_api_analyze_dual_upload_mismatch_error PASSED [ 11%]
tests/test_api.py::test_api_health_endpoint PASSED                       [ 12%]
tests/test_api.py::test_api_encode_success PASSED                        [ 14%]
tests/test_api.py::test_api_decode_success PASSED                        [ 16%]
tests/test_api.py::test_api_encode_decode_roundtrip_unicode PASSED       [ 18%]
tests/test_api.py::test_api_decode_wrong_password PASSED                 [ 20%]
tests/test_api.py::test_api_encode_oversized_message PASSED              [ 22%]
tests/test_api.py::test_api_invalid_image_corrupted_data PASSED          [ 24%]
tests/test_api.py::test_api_missing_required_fields PASSED               [ 25%]
tests/test_api.py::test_api_unsupported_file_format PASSED               [ 27%]
tests/test_api.py::test_api_analyze_clean_and_stego_images PASSED        [ 29%]
tests/test_api.py::test_api_decode_image_without_payload PASSED          [ 31%]
tests/test_api.py::test_api_error_response_structure PASSED              [ 33%]
tests/test_encryption.py::test_derive_key_length_and_determinism PASSED  [ 35%]
tests/test_encryption.py::test_derive_key_salt_and_password_uniqueness PASSED [ 37%]
tests/test_encryption.py::test_derive_key_invalid_inputs PASSED          [ 38%]
tests/test_encryption.py::test_encrypt_decrypt_normal_message PASSED     [ 40%]
tests/test_encryption.py::test_encrypt_decrypt_empty_message PASSED      [ 42%]
tests/test_encryption.py::test_encrypt_decrypt_unicode_and_emojis PASSED [ 44%]
tests/test_encryption.py::test_encrypt_decrypt_long_message PASSED       [ 46%]
tests/test_encryption.py::test_ciphertext_randomness_and_nonce_uniqueness PASSED [ 48%]
tests/test_encryption.py::test_wrong_password_fails_decryption PASSED    [ 50%]
tests/test_encryption.py::test_tampered_ciphertext_fails_authentication PASSED [ 51%]
tests/test_encryption.py::test_tampered_nonce_fails_authentication PASSED [ 53%]
tests/test_encryption.py::test_malformed_encrypted_payload PASSED        [ 55%]
tests/test_encryption.py::test_end_to_end_stego_encryption_pipeline PASSED [ 57%]
tests/test_encryption.py::test_end_to_end_unencrypted_backward_compatibility PASSED [ 59%]
tests/test_health.py::test_health_check PASSED                           [ 61%]
tests/test_health.py::test_root_endpoint PASSED                          [ 62%]
tests/test_security.py::test_security_oversized_file_upload PASSED       [ 64%]
tests/test_security.py::test_security_extension_spoofing_rejected PASSED [ 66%]
tests/test_security.py::test_security_oversized_image_dimensions PASSED  [ 68%]
tests/test_security.py::test_security_empty_or_whitespace_message PASSED [ 70%]
tests/test_security.py::test_security_empty_password PASSED              [ 72%]
tests/test_security.py::test_security_tampered_stego_bits PASSED         [ 74%]
tests/test_security.py::test_security_error_response_sanitization PASSED [ 75%]
tests/test_steganography.py::test_encode_and_decode_normal_message PASSED [ 77%]
tests/test_steganography.py::test_encode_and_decode_empty_message PASSED [ 79%]
tests/test_steganography.py::test_encode_and_decode_unicode_multilingual_emojis PASSED [ 81%]
tests/test_steganography.py::test_encode_and_decode_long_message PASSED  [ 83%]
tests/test_steganography.py::test_message_larger_than_capacity_raises_error PASSED [ 85%]
tests/test_steganography.py::test_corrupted_payload_length_header PASSED [ 87%]
tests/test_steganography.py::test_corrupted_utf8_payload PASSED          [ 88%]
tests/test_steganography.py::test_image_without_payload PASSED           [ 90%]
tests/test_steganography.py::test_multiple_encode_decode_rgba_and_png_persistence PASSED [ 92%]
tests/test_steganography.py::test_exact_message_matching PASSED          [ 94%]
tests/test_steganography.py::test_original_image_not_modified PASSED     [ 96%]
tests/test_steganography.py::test_capacity_calculation_edge_cases PASSED [ 98%]
tests/test_steganography.py::test_invalid_input_types PASSED             [100%]

============================= 54 passed in 4.97s ==============================
```
