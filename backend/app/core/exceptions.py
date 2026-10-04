"""Custom exception classes for StegoVault steganography and cryptography engine."""


class StegoVaultError(Exception):
    """Base exception class for all StegoVault exceptions."""
    pass


class StegoCapacityError(StegoVaultError):
    """Raised when the message/payload size exceeds image capacity."""
    pass


class StegoPayloadError(StegoVaultError):
    """Raised when payload header is missing, invalid, or corrupted."""
    pass


class StegoImageError(StegoVaultError):
    """Raised when an image format or color mode is unsupported or invalid."""
    pass


class StegoCryptoError(StegoVaultError):
    """Base exception class for cryptography-related errors."""
    pass


class StegoDecryptionError(StegoCryptoError):
    """Raised when decryption fails due to invalid password or authentication tag mismatch."""
    pass
