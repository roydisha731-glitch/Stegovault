"""StegoVault Cryptography Service (AES-256-GCM + Scrypt).

This module provides high-assurance cryptographic services for securing payloads
prior to steganographic embedding.

Cryptographic Architecture:
- Key Derivation Function (KDF): Scrypt (RFC 7914 / OWASP aligned)
  - v2 (current default for new encodings):
    - Memory cost (N): 2^17 (131,072 iterations, ~128 MiB RAM)
    - Block size (r): 8
    - Parallelization (p): 1
    - Parameters (log2_n, r, p) stored in the authenticated header and bound via AAD
  - v1 (legacy backward-compatible decoding):
    - Fixed N = 2^14 (16,384), r = 8, p = 1 (~16 MiB RAM)
  - Key length: 32 bytes (256 bits)
  - Salt: 16 bytes cryptographically secure random bytes (os.urandom)
- Symmetric Cipher: AES-256-GCM (Authenticated Encryption with Associated Data)
  - Key: 256-bit Scrypt-derived key
  - Nonce/IV: 12 bytes (96 bits) cryptographically secure random bytes (os.urandom)
  - Authentication Tag: 16 bytes (128 bits) appended to ciphertext

Binary Payload Structures:
v1 (49 bytes overhead):
  MAGIC (4B: b"SVCR") | VERSION (1B: 0x01) | SALT (16B) | NONCE (12B) | CIPHERTEXT + TAG

v2 (52 bytes overhead):
  MAGIC (4B: b"SVCR") | VERSION (1B: 0x02) | LOG2_N (1B) | R (1B) | P (1B) | SALT (16B) | NONCE (12B) | CIPHERTEXT + TAG
"""

import os
from typing import Union

from cryptography.exceptions import InvalidTag
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.scrypt import Scrypt

from app.core.exceptions import (
    StegoCryptoError,
    StegoDecryptionError,
)

# Cryptographic Constants
CRYPTO_MAGIC = b"SVCR"
CRYPTO_MAGIC_LEN = len(CRYPTO_MAGIC)  # 4 bytes
CRYPTO_VERSION_V1 = 0x01
CRYPTO_VERSION_V2 = 0x02
CRYPTO_VERSION = CRYPTO_VERSION_V2  # Active default for new encodings

SALT_SIZE = 16  # 128 bits
NONCE_SIZE = 12  # 96 bits (standard GCM nonce size)
TAG_SIZE = 16  # 128 bits (GCM authentication tag)
KDF_PARAMS_SIZE_V2 = 3  # 1B log2(N) + 1B r + 1B p

HEADER_SIZE_V1 = CRYPTO_MAGIC_LEN + 1 + SALT_SIZE + NONCE_SIZE  # 33 bytes
MIN_ENCRYPTED_LEN_V1 = HEADER_SIZE_V1 + TAG_SIZE  # 49 bytes

HEADER_SIZE_V2 = CRYPTO_MAGIC_LEN + 1 + KDF_PARAMS_SIZE_V2 + SALT_SIZE + NONCE_SIZE  # 36 bytes
MIN_ENCRYPTED_LEN_V2 = HEADER_SIZE_V2 + TAG_SIZE  # 52 bytes

HEADER_SIZE = HEADER_SIZE_V2
MIN_ENCRYPTED_LEN = MIN_ENCRYPTED_LEN_V2

# Legacy v1 Scrypt Parameters
SCRYPT_V1_LOG2_N = 14
SCRYPT_V1_N = 1 << SCRYPT_V1_LOG2_N  # 16,384
SCRYPT_V1_R = 8
SCRYPT_V1_P = 1

# OWASP-aligned v2 Scrypt Parameters (N=2^17, r=8, p=1 -> ~128 MiB RAM)
SCRYPT_V2_LOG2_N = 17
SCRYPT_V2_N = 1 << SCRYPT_V2_LOG2_N  # 131,072
SCRYPT_V2_R = 8
SCRYPT_V2_P = 1

# Active defaults (aliases preserved for callers)
SCRYPT_N = SCRYPT_V2_N
SCRYPT_R = SCRYPT_V2_R
SCRYPT_P = SCRYPT_V2_P
KEY_LENGTH = 32  # 256-bit key for AES-256

# Strict anti-DoS parameter bounds enforced when parsing untrusted v2 headers
MIN_SCRYPT_LOG2_N = 14
MAX_SCRYPT_LOG2_N = 17
MIN_SCRYPT_R = 1
MAX_SCRYPT_R = 8
MIN_SCRYPT_P = 1
MAX_SCRYPT_P = 4
MAX_SCRYPT_MEMORY_BYTES = 128 * 1024 * 1024  # 128 MiB hard ceiling per derivation


def _validate_scrypt_params(log2_n: int, r: int, p: int) -> int:
    """Validate Scrypt parameters against safety bounds to prevent memory DoS."""
    if not (MIN_SCRYPT_LOG2_N <= log2_n <= MAX_SCRYPT_LOG2_N):
        raise StegoCryptoError("Unsupported or unsafe Scrypt cost parameter in payload header.")
    if not (MIN_SCRYPT_R <= r <= MAX_SCRYPT_R):
        raise StegoCryptoError("Unsupported or unsafe Scrypt block size in payload header.")
    if not (MIN_SCRYPT_P <= p <= MAX_SCRYPT_P):
        raise StegoCryptoError("Unsupported or unsafe Scrypt parallelization factor in payload header.")

    n = 1 << log2_n
    estimated_memory = 128 * n * r
    if estimated_memory > MAX_SCRYPT_MEMORY_BYTES:
        raise StegoCryptoError("Scrypt parameters in payload exceed maximum safe memory ceiling.")
    return n


def derive_key(
    password: Union[str, bytes],
    salt: bytes,
    *,
    n: int = SCRYPT_N,
    r: int = SCRYPT_R,
    p: int = SCRYPT_P,
) -> bytes:
    """Derive a 256-bit AES key from a password using Scrypt.

    Args:
        password: User-provided passphrase (str or bytes).
        salt: 16-byte random salt.
        n: Scrypt CPU/memory cost (power of two).
        r: Scrypt block size parameter.
        p: Scrypt parallelization parameter.

    Returns:
        bytes: 32-byte derived cryptographic key.

    Raises:
        StegoCryptoError: If password is empty, salt is invalid, or KDF parameters are unsafe.
    """
    if not password:
        raise StegoCryptoError("Password cannot be empty.")
    if not isinstance(salt, (bytes, bytearray)) or len(salt) != SALT_SIZE:
        raise StegoCryptoError(f"Salt must be exactly {SALT_SIZE} bytes.")

    if n <= 0 or (n & (n - 1)) != 0:
        raise StegoCryptoError("Scrypt cost parameter N must be a power of two.")
    log2_n = n.bit_length() - 1
    _validate_scrypt_params(log2_n, r, p)

    password_bytes = password.encode("utf-8") if isinstance(password, str) else bytes(password)

    kdf = Scrypt(
        salt=bytes(salt),
        length=KEY_LENGTH,
        n=n,
        r=r,
        p=p,
    )
    return kdf.derive(password_bytes)


def is_encrypted_payload(data: Union[bytes, bytearray]) -> bool:
    """Check if the provided binary data contains a valid StegoVault crypto header (v1 or v2).

    Args:
        data: Raw payload bytes to check.

    Returns:
        bool: True if data starts with SVCR magic and a supported version with valid minimum length.
    """
    if not isinstance(data, (bytes, bytearray)) or len(data) < MIN_ENCRYPTED_LEN_V1:
        return False
    if data[:CRYPTO_MAGIC_LEN] != CRYPTO_MAGIC:
        return False
    version = data[CRYPTO_MAGIC_LEN]
    if version == CRYPTO_VERSION_V1:
        return len(data) >= MIN_ENCRYPTED_LEN_V1
    if version == CRYPTO_VERSION_V2:
        return len(data) >= MIN_ENCRYPTED_LEN_V2
    return False


def encrypt_data(
    data: Union[str, bytes],
    password: str,
    *,
    version: int = CRYPTO_VERSION_V2,
) -> bytes:
    """Encrypt plaintext data using Scrypt key derivation and AES-256-GCM.

    Defaults to v2 (OWASP-aligned Scrypt N=2^17, r=8, p=1) with authenticated KDF
    parameters and salt bound in AAD. Supports version=CRYPTO_VERSION_V1 only for
    backward-compatibility verification.

    Args:
        data: Plaintext message string or raw bytes to encrypt.
        password: Secret passphrase used for encryption key derivation.
        version: Cryptographic container format version (default: 0x02).

    Returns:
        bytes: Encrypted binary payload.

    Raises:
        StegoCryptoError: If password is empty, version is unsupported, or encryption fails.
    """
    if not password:
        raise StegoCryptoError("A password is required for encryption.")

    if isinstance(data, str):
        plaintext_bytes = data.encode("utf-8")
    elif isinstance(data, (bytes, bytearray)):
        plaintext_bytes = bytes(data)
    else:
        raise TypeError("Data to encrypt must be a string or bytes.")

    salt = os.urandom(SALT_SIZE)
    nonce = os.urandom(NONCE_SIZE)

    if version == CRYPTO_VERSION_V2:
        key = derive_key(password, salt, n=SCRYPT_V2_N, r=SCRYPT_V2_R, p=SCRYPT_V2_P)
        header_prefix = (
            CRYPTO_MAGIC
            + bytes([CRYPTO_VERSION_V2, SCRYPT_V2_LOG2_N, SCRYPT_V2_R, SCRYPT_V2_P])
            + salt
        )
        aesgcm = AESGCM(key)
        ciphertext_with_tag = aesgcm.encrypt(nonce, plaintext_bytes, associated_data=header_prefix)
        return header_prefix + nonce + ciphertext_with_tag

    if version == CRYPTO_VERSION_V1:
        key = derive_key(password, salt, n=SCRYPT_V1_N, r=SCRYPT_V1_R, p=SCRYPT_V1_P)
        aad = CRYPTO_MAGIC + bytes([CRYPTO_VERSION_V1])
        aesgcm = AESGCM(key)
        ciphertext_with_tag = aesgcm.encrypt(nonce, plaintext_bytes, associated_data=aad)
        return aad + salt + nonce + ciphertext_with_tag

    raise StegoCryptoError(f"Unsupported crypto payload version: {version}.")


def decrypt_data(encrypted_data: bytes, password: str) -> str:
    """Decrypt and authenticate an AES-256-GCM encrypted StegoVault payload (v1 or v2).

    Args:
        encrypted_data: Binary encrypted payload bytes.
        password: Secret passphrase used during encryption.

    Returns:
        str: Decrypted plaintext string.

    Raises:
        StegoCryptoError: If the payload structure or KDF header is invalid or password is empty.
        StegoDecryptionError: If the password is incorrect or the ciphertext/header was tampered with.
    """
    if not password:
        raise StegoCryptoError("A password is required for decryption.")

    if not isinstance(encrypted_data, (bytes, bytearray)):
        raise TypeError("Encrypted data must be bytes.")

    raw = bytes(encrypted_data)
    if len(raw) < MIN_ENCRYPTED_LEN_V1:
        raise StegoCryptoError(
            f"Invalid encrypted payload: minimum length is {MIN_ENCRYPTED_LEN_V1} bytes, got {len(raw)} bytes."
        )

    magic = raw[:CRYPTO_MAGIC_LEN]
    version = raw[CRYPTO_MAGIC_LEN]

    if magic != CRYPTO_MAGIC:
        raise StegoCryptoError("Invalid payload format: StegoVault crypto magic header mismatch.")

    if version == CRYPTO_VERSION_V1:
        pos = CRYPTO_MAGIC_LEN + 1
        salt = raw[pos : pos + SALT_SIZE]
        pos += SALT_SIZE
        nonce = raw[pos : pos + NONCE_SIZE]
        pos += NONCE_SIZE
        ciphertext_with_tag = raw[pos:]

        key = derive_key(password, salt, n=SCRYPT_V1_N, r=SCRYPT_V1_R, p=SCRYPT_V1_P)
        aad = CRYPTO_MAGIC + bytes([CRYPTO_VERSION_V1])

    elif version == CRYPTO_VERSION_V2:
        if len(raw) < MIN_ENCRYPTED_LEN_V2:
            raise StegoCryptoError(
                f"Invalid v2 encrypted payload: minimum length is {MIN_ENCRYPTED_LEN_V2} bytes, got {len(raw)} bytes."
            )

        pos = CRYPTO_MAGIC_LEN + 1
        log2_n = raw[pos]
        r = raw[pos + 1]
        p = raw[pos + 2]
        n = _validate_scrypt_params(log2_n, r, p)
        pos += KDF_PARAMS_SIZE_V2

        salt = raw[pos : pos + SALT_SIZE]
        pos += SALT_SIZE
        nonce = raw[pos : pos + NONCE_SIZE]
        pos += NONCE_SIZE
        ciphertext_with_tag = raw[pos:]

        key = derive_key(password, salt, n=n, r=r, p=p)
        # Bind magic, version, KDF parameters, and salt as AAD
        aad = raw[: CRYPTO_MAGIC_LEN + 1 + KDF_PARAMS_SIZE_V2 + SALT_SIZE]

    else:
        raise StegoCryptoError(
            f"Unsupported crypto payload version: {version}. Supported versions: 1, 2."
        )

    aesgcm = AESGCM(key)
    try:
        decrypted_bytes = aesgcm.decrypt(nonce, ciphertext_with_tag, associated_data=aad)
    except InvalidTag as err:
        raise StegoDecryptionError(
            "Decryption failed: incorrect password or corrupted/tampered payload."
        ) from err

    try:
        return decrypted_bytes.decode("utf-8")
    except UnicodeDecodeError as err:
        raise StegoCryptoError(
            f"Decrypted data could not be parsed as valid UTF-8 string: {err}"
        ) from err
