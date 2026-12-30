"""Comprehensive Pytest test suite for StegoVault AES-256-GCM and Scrypt Encryption."""

import os
import sys
from pathlib import Path
import pytest
from PIL import Image

# Ensure backend directory is in python path
backend_dir = Path(__file__).resolve().parent.parent
if str(backend_dir) not in sys.path:
    sys.path.insert(0, str(backend_dir))

from app.services.encryption import (
    derive_key,
    encrypt_data,
    decrypt_data,
    is_encrypted_payload,
    CRYPTO_MAGIC,
    CRYPTO_VERSION,
    SALT_SIZE,
    NONCE_SIZE,
    KEY_LENGTH,
)
from app.services.steganography import (
    encode_message,
    decode_message,
    has_payload,
)
from app.core.exceptions import (
    StegoCryptoError,
    StegoDecryptionError,
)


# 1. Key Derivation (Scrypt) Tests
def test_derive_key_length_and_determinism():
    """Verify Scrypt derives a 32-byte key deterministically for identical inputs."""
    password = "SuperSecretPassword123!"
    salt = os.urandom(SALT_SIZE)

    key1 = derive_key(password, salt)
    key2 = derive_key(password, salt)

    assert len(key1) == KEY_LENGTH
    assert key1 == key2


def test_derive_key_salt_and_password_uniqueness():
    """Verify different salts or passwords produce completely distinct keys."""
    salt1 = os.urandom(SALT_SIZE)
    salt2 = os.urandom(SALT_SIZE)
    password = "MasterPassword"

    key1 = derive_key(password, salt1)
    key2 = derive_key(password, salt2)
    key3 = derive_key("DifferentPassword", salt1)

    assert key1 != key2
    assert key1 != key3


def test_derive_key_invalid_inputs():
    """Test derive_key rejection of empty passwords or improper salt sizes."""
    salt = os.urandom(SALT_SIZE)
    with pytest.raises(StegoCryptoError):
        derive_key("", salt)

    with pytest.raises(StegoCryptoError):
        derive_key("password", b"short_salt")


# 2. Encrypt & Decrypt Standard Payloads
def test_encrypt_decrypt_normal_message():
    """Test encrypting and decrypting a standard text message."""
    plaintext = "Confidential Operation: CyberSecurity Research 2026"
    password = "StrongPassword#2026"

    ciphertext = encrypt_data(plaintext, password)
    assert is_encrypted_payload(ciphertext)

    decrypted = decrypt_data(ciphertext, password)
    assert decrypted == plaintext


def test_encrypt_decrypt_empty_message():
    """Test encrypting and decrypting an empty string."""
    plaintext = ""
    password = "VaultPassword"

    ciphertext = encrypt_data(plaintext, password)
    assert is_encrypted_payload(ciphertext)

    decrypted = decrypt_data(ciphertext, password)
    assert decrypted == plaintext


def test_encrypt_decrypt_unicode_and_emojis():
    """Test encryption and decryption of complex multilingual UTF-8 strings."""
    plaintext = "🔐 TopSecret: 密码 / رمز سري / Ασφάλεια / Déjà vu / 🚀🛡️💎"
    password = "Passphrase_With_Accents_é_ü_ñ"

    ciphertext = encrypt_data(plaintext, password)
    decrypted = decrypt_data(ciphertext, password)
    assert decrypted == plaintext


def test_encrypt_decrypt_long_message():
    """Test encrypting and decrypting a large multi-kilobyte text."""
    plaintext = "StegoVault AES-256-GCM payload testing chunk. " * 100
    password = "LongPayloadPassword!#"

    ciphertext = encrypt_data(plaintext, password)
    decrypted = decrypt_data(ciphertext, password)
    assert decrypted == plaintext


# 3. Cryptographic Security Tests
def test_ciphertext_randomness_and_nonce_uniqueness():
    """Verify that encrypting the same text twice with same password produces distinct ciphertexts."""
    plaintext = "Identical message content"
    password = "SamePassword"

    ct1 = encrypt_data(plaintext, password)
    ct2 = encrypt_data(plaintext, password)

    assert ct1 != ct2  # Different salt and nonce
    assert decrypt_data(ct1, password) == plaintext
    assert decrypt_data(ct2, password) == plaintext


def test_wrong_password_fails_decryption():
    """Verify that attempting decryption with an invalid password raises StegoDecryptionError."""
    plaintext = "Classified secret data"
    correct_password = "CorrectKey123"
    wrong_password = "WrongPassword456"

    ciphertext = encrypt_data(plaintext, correct_password)

    with pytest.raises(StegoDecryptionError) as excinfo:
        decrypt_data(ciphertext, wrong_password)
    assert "Decryption failed: incorrect password or corrupted/tampered payload" in str(excinfo.value)


def test_tampered_ciphertext_fails_authentication():
    """Verify that AES-GCM detects any bit modification in ciphertext (tamper-proof)."""
    plaintext = "Authenticated data integrity test"
    password = "IntegrityPassword"

    ciphertext = bytearray(encrypt_data(plaintext, password))
    # Flip a single bit in the ciphertext section
    ciphertext[-1] ^= 0x01

    with pytest.raises(StegoDecryptionError):
        decrypt_data(bytes(ciphertext), password)


def test_tampered_nonce_fails_authentication():
    """Verify that AES-GCM detects modifications to the nonce in v2 payloads."""
    plaintext = "Nonce tamper test"
    password = "NoncePassword"

    ciphertext = bytearray(encrypt_data(plaintext, password))
    # v2 header: MAGIC(4) + VERSION(1) + KDF_PARAMS(3) + SALT(16) = 24 -> nonce starts at byte 24
    nonce_pos = 24
    ciphertext[nonce_pos] ^= 0x01

    with pytest.raises(StegoDecryptionError):
        decrypt_data(bytes(ciphertext), password)


def test_malformed_encrypted_payload():
    """Verify rejection of truncated or invalid payload structures."""
    with pytest.raises(StegoCryptoError):
        decrypt_data(b"too_short", "password")

    with pytest.raises(StegoCryptoError):
        # Invalid magic header
        bad_magic = b"XXXX\x01" + os.urandom(16) + os.urandom(12) + os.urandom(32)
        decrypt_data(bad_magic, "password")


# 4. End-to-End Pipeline Integration (LSB + AES-256-GCM)
def test_end_to_end_stego_encryption_pipeline():
    """Test full pipeline: Plaintext -> AES-256-GCM -> LSB Image Embedding -> LSB Extract -> AES Decrypt."""
    img = Image.new("RGB", (100, 100), color=(10, 20, 30))
    secret = "StegoVault::Encrypted::Classified::Data::2026"
    password = "MasterVaultPassword99"

    # Encode with encryption
    stego_img = encode_message(img, secret, password=password)
    assert has_payload(stego_img)

    # Decode without password raises StegoDecryptionError instructing that password is required
    with pytest.raises(StegoDecryptionError) as excinfo:
        decode_message(stego_img)
    assert "This payload is encrypted with AES-256-GCM" in str(excinfo.value)

    # Decode with wrong password raises StegoDecryptionError
    with pytest.raises(StegoDecryptionError) as excinfo:
        decode_message(stego_img, password="WrongPassword")
    assert "Decryption failed" in str(excinfo.value)

    # Decode with correct password succeeds and recovers exact message
    recovered = decode_message(stego_img, password=password)
    assert recovered == secret


def test_end_to_end_unencrypted_backward_compatibility():
    """Verify that unencrypted payloads continue to work transparently without password."""
    img = Image.new("RGB", (80, 80), color=(50, 60, 70))
    secret = "Unencrypted message from Phase 2"

    stego_img = encode_message(img, secret)
    recovered = decode_message(stego_img)
    assert recovered == secret
