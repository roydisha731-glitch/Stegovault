# Security Policy

## Supported Versions

Security fixes and hardening updates are maintained on the `main` branch of StegoVault:

| Version / Branch | Supported |
| :--- | :--- |
| `main` (`v1.1.x`) | Yes |
| Earlier checkpoints (`< v1.1`) | No — please upgrade to `main` |

---

## Reporting a Vulnerability

**Please do not report security vulnerabilities through public GitHub issues, pull requests, or discussions.**

If you discover a security vulnerability in StegoVault (cryptography, steganography, authentication, input validation, rate limiting, CSRF, or dependency exposure):

1. Use **GitHub Private Vulnerability Reporting** on this repository (`Security` tab -> `Advisories` -> `Report a vulnerability`), if enabled, **or** contact the repository maintainer (`@roydisha731-glitch`) privately before any public disclosure.
2. Include as much of the following as possible:
   - Affected component(s) and file path(s)
   - Clear reproduction steps or a minimal proof-of-concept
   - Impact assessment (confidentiality, integrity, availability)
   - Any suggested mitigation or patch
3. Please allow reasonable time for investigation and remediation before public disclosure.

---

## Security Architecture Summary

StegoVault implements defense-in-depth controls across cryptography, authentication, and input processing:

- **Authenticated Encryption (AEAD):** AES-256-GCM with fresh 12-byte random nonces (`os.urandom`), 16-byte authentication tags, and AAD binding of container magic, version, KDF parameters, and salt.
- **Memory-Hard Key Derivation:** Scrypt v2 (`N = 2^17 = 131,072`, `r = 8`, `p = 1`, ~128 MiB RAM) for all newly encoded messages, with strict anti-DoS KDF header bounds during decryption and backward-compatible decoding for legacy v1 (`N = 2^14`) payloads.
- **Passphrase Policy:** Minimum 12-character encryption passphrase required for newly encoded payloads (`MIN_ENCODE_PASSPHRASE_LENGTH=12`); decoding accepts legacy passphrases for backward compatibility.
- **Resource & Concurrency Protection:** Bounded `asyncio.Semaphore` (`MAX_CONCURRENT_CRYPTO_OPS`, returning HTTP `503` under saturation) with worker-thread offloading; chunked upload size caps (`15 MB`); magic-byte signature validation (`PNG`/`BMP`); pre-load dimension (`4096x4096`) and pixel (`25 MP`) limits.
- **Authentication & Web Security:** Argon2id password hashing (`m=65536 KiB`, `t=3`, `p=4`) with constant-time dummy verification for unknown emails, `HttpOnly` JWT cookies, Origin/Referer CSRF verification, `Cache-Control: no-store` on sensitive endpoints, fail-fast production config validation, and proxy-aware `slowapi` rate limiting (`TRUST_PROXY_HEADERS=false` by default).
- **Zero Disk Persistence:** Uploaded images, passphrases, plaintext messages, and stego carriers are processed in volatile memory (`io.BytesIO`) and are never written to disk or logged.

---

## Known Limitations & Out-of-Scope Threats

- **Statistical Steganalysis:** Spatial-domain LSB embedding is visually imperceptible (`PSNR > 50 dB` for typical payloads) but is not immune to statistical detection (such as Chi-Square or RS analysis) at high payload utilization. Encryption protects confidentiality even if payload presence is detected.
- **Lossy Recompression:** Converting a stego PNG/BMP to JPEG, resizing, or uploading through image-transcoding platforms destroys the embedded LSB bitstream.
- **Client-Side Compromise:** StegoVault cannot protect passphrases or plaintext on an already compromised client device.

For full architectural details, see [docs/security.md](docs/security.md), [docs/security-architecture.md](docs/security-architecture.md), and [docs/threat-model.md](docs/threat-model.md).
