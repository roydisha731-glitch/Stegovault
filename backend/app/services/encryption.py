"""StegoVault Cryptography Service (AES-256-GCM + Scrypt).

This module provides high-assurance cryptographic services for securing payloads
prior to steganographic embedding.

Cryptographic Architecture:
- Key Derivation Function (KDF): Scrypt (RFC 7914 / OWASP recommended parameters)
  - Memory cost (N): 2^14 (16,384 iterations)
  - Block size (r): 8
  - Parallelization (p): 1
  - Key length: 32 bytes (256 bits)
  - Salt: 16 bytes cryptographically secure random bytes (os.urandom)
- Symmetric Cipher: AES-256-GCM (Authenticated Encryption with Associated Data)
  - Key: 256-bit Scrypt-derived key
  - Nonce/IV: 12 bytes (96 bits) cryptographically secure random bytes (os.urandom)
  - Authentication Tag: 16 bytes (128 bits) appended to ciphertext

Binary Payload Structure:
┌─────────────────────┬──────────────┬──────────────┬──────────────┬─────────────────────────┐
│ Header Magic (4 B)  │ Version (1 B)│ Salt (16 B)  │ Nonce (12 B) │ Ciphertext + Tag (N B)  │
│ b"SVCR"             │ 0x01         │ os.urandom   │ os.urandom   │ AES-256-GCM Output      │
└─────────────────────┴──────────────┴──────────────┴──────────────┴─────────────────────────┘
Total cryptographic metadata overhead = 4 + 1 + 16 + 12 + 16 = 49 bytes.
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
CRYPTO_VERSION = 0x01  # Version 1
SALT_SIZE = 16  # 128 bits
NONCE_SIZE = 12  # 96 bits (standard GCM nonce size)
TAG_SIZE = 16  # 128 bits (GCM authentication tag)
HEADER_SIZE = CRYPTO_MAGIC_LEN + 1 + SALT_SIZE + NONCE_SIZE  # 33 bytes
MIN_ENCRYPTED_LEN = HEADER_SIZE + TAG_SIZE  # 49 bytes minimum (empty payload + tag)

# Scrypt KDF Parameters (OWASP compliant for password hashing & key derivation)
# N = 16384 (2^14 CPU/memory cost), r = 8 (RAM block size), p = 1 (parallelization)
SCRYPT_N = 2**14
SCRYPT_R = 8
SCRYPT_P = 1
KEY_LENGTH = 32  # 256-bit key for AES-256


def derive_key(password: Union[str, bytes], salt: bytes) -> bytes:
    """Derive a 256-bit AES key from a password using Scrypt.
    
    Args:
        password: User-provided passphrase (str or bytes).
        salt: 16-byte random salt.
        
    Returns:
        bytes: 32-byte derived cryptographic key.
        
    Raises:
        StegoCryptoError: If password is empty or salt is invalid.
    """
    if not password:
        raise StegoCryptoError("Password cannot be empty.")
    if not isinstance(salt, (bytes, bytearray)) or len(salt) != SALT_SIZE:
        raise StegoCryptoError(f"Salt must be exactly {SALT_SIZE} bytes.")

    password_bytes = password.encode("utf-8") if isinstance(password, str) else bytes(password)

    kdf = Scrypt(
        salt=salt,
        length=KEY_LENGTH,
        n=SCRYPT_N,
        r=SCRYPT_R,
        p=SCRYPT_P,
    )
    return kdf.derive(password_bytes)


def is_encrypted_payload(data: Union[bytes, bytearray]) -> bool:
    """Check if the provided binary data contains a valid StegoVault crypto header.
    
    Args:
        data: Raw payload bytes to check.
        
    Returns:
        bool: True if data starts with SVCR magic and version 0x01.
    """
    if not isinstance(data, (bytes, bytearray)) or len(data) < MIN_ENCRYPTED_LEN:
        return False
    return data[:CRYPTO_MAGIC_LEN] == CRYPTO_MAGIC and data[CRYPTO_MAGIC_LEN] == CRYPTO_VERSION


def encrypt_data(data: Union[str, bytes], password: str) -> bytes:
    """Encrypt plaintext data using Scrypt key derivation and AES-256-GCM.
    
    Args:
        data: Plaintext message string or raw bytes to encrypt.
        password: Secret passphrase used for encryption key derivation.
        
    Returns:
        bytes: Encrypted binary payload containing MAGIC + VERSION + SALT + NONCE + CIPHERTEXT + TAG.
        
    Raises:
        StegoCryptoError: If password is empty or data cannot be encrypted.
    """
    if not password:
        raise StegoCryptoError("A password is required for encryption.")

    # Convert data to bytes
    if isinstance(data, str):
        plaintext_bytes = data.encode("utf-8")
    elif isinstance(data, (bytes, bytearray)):
        plaintext_bytes = bytes(data)
    else:
        raise TypeError("Data to encrypt must be a string or bytes.")

    # Generate cryptographically secure random salt and nonce
    salt = os.urandom(SALT_SIZE)
    nonce = os.urandom(NONCE_SIZE)

    # Derive 256-bit encryption key from password
    key = derive_key(password, salt)

    # Associated Authenticated Data (AAD) binds the header metadata to the ciphertext
    aad = CRYPTO_MAGIC + bytes([CRYPTO_VERSION])

    # Perform AES-256-GCM encryption
    aesgcm = AESGCM(key)
    ciphertext_with_tag = aesgcm.encrypt(nonce, plaintext_bytes, associated_data=aad)

    # Pack into container format: MAGIC (4B) + VERSION (1B) + SALT (16B) + NONCE (12B) + CIPHERTEXT+TAG
    return aad + salt + nonce + ciphertext_with_tag


def decrypt_data(encrypted_data: bytes, password: str) -> str:
    """Decrypt and authenticate an AES-256-GCM encrypted StegoVault payload.
    
    Args:
        encrypted_data: Binary encrypted payload bytes.
        password: Secret passphrase used during encryption.
        
    Returns:
        str: Decrypted plaintext string.
        
    Raises:
        StegoCryptoError: If the payload structure is invalid or password is empty.
        StegoDecryptionError: If the password is incorrect or the ciphertext was tampered with.
    """
    if not password:
        raise StegoCryptoError("A password is required for decryption.")

    if not isinstance(encrypted_data, (bytes, bytearray)):
        raise TypeError("Encrypted data must be bytes.")

    if len(encrypted_data) < MIN_ENCRYPTED_LEN:
        raise StegoCryptoError(
            f"Invalid encrypted payload: minimum length is {MIN_ENCRYPTED_LEN} bytes, got {len(encrypted_data)} bytes."
        )

    # Parse and verify header
    magic = encrypted_data[:CRYPTO_MAGIC_LEN]
    version = encrypted_data[CRYPTO_MAGIC_LEN]

    if magic != CRYPTO_MAGIC:
        raise StegoCryptoError("Invalid payload format: StegoVault crypto magic header mismatch.")

    if version != CRYPTO_VERSION:
        raise StegoCryptoError(f"Unsupported crypto payload version: {version}. Expected: {CRYPTO_VERSION}.")

    # Extract Salt, Nonce, and Ciphertext
    pos = CRYPTO_MAGIC_LEN + 1
    salt = encrypted_data[pos : pos + SALT_SIZE]
    pos += SALT_SIZE
    nonce = encrypted_data[pos : pos + NONCE_SIZE]
    pos += NONCE_SIZE
    ciphertext_with_tag = encrypted_data[pos:]

    # Derive key from password and extracted salt
    key = derive_key(password, salt)

    # Reconstruct AAD for verification
    aad = CRYPTO_MAGIC + bytes([CRYPTO_VERSION])

    # Perform authenticated decryption
    aesgcm = AESGCM(key)
    try:
        decrypted_bytes = aesgcm.decrypt(nonce, ciphertext_with_tag, associated_data=aad)
    except InvalidTag as err:
        raise StegoDecryptionError(
            "Decryption failed: incorrect password or corrupted/tampered payload."
        ) from err

    # Decode plaintext as UTF-8
    try:
        return decrypted_bytes.decode("utf-8")
    except UnicodeDecodeError as err:
        raise StegoCryptoError(
            f"Decrypted data could not be parsed as valid UTF-8 string: {err}"
        ) from err
