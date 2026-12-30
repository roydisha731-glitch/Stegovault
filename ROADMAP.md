# StegoVault Roadmap

This roadmap outlines planned enhancements for StegoVault based on the current `v1.1` architecture. Items are organized by priority and are subject to change based on security research and community feedback.

---

## Completed Foundation (`v1.0` – `v1.1`)
- Authenticated REST API (FastAPI + SQLAlchemy + Alembic + Argon2id + HttpOnly JWT cookies)
- AES-256-GCM authenticated encryption with OWASP-aligned Scrypt v2 (`N=2^17`) and legacy v1 (`N=2^14`) backward-compatible decoding
- Lossless RGB/RGBA LSB steganography with alpha-channel preservation and zero disk persistence
- Bounded cryptographic concurrency (`HTTP 503` backpressure) and worker-thread offloading
- Minimum 12-character encode passphrase policy, CSRF Origin verification, constant-time login mitigation, and proxy-safe rate limiting
- Responsive React 19 + Vite + Tailwind CSS v4 frontend with dark forest-green & gold vault interface
- Image analysis & fidelity metrics API (`POST /api/stego/analyze`: Shannon entropy, Chi-Square, LSB distribution, RGB histograms, MSE/PSNR)
- 95 automated backend tests + GitHub Actions CI & Dependabot automation

---

## Near-Term Improvements (`v1.2`)
- **Automated Frontend Tests:** Add Vitest + React Testing Library unit and component tests (passphrase validation, `ImageDropzone` reset, API error handling) and wire them into CI.
- **PostgreSQL CI Verification:** Add a PostgreSQL service container in GitHub Actions to run `alembic upgrade head` and the pytest suite against live PostgreSQL in addition to SQLite.
- **Token Revocation / Refresh Sessions:** Support server-side session revocation on logout and short-lived access tokens with rotating refresh cookies.
- **Containerization:** Add hardened, non-root `Dockerfile` and `docker-compose.yml` templates for reproducible self-hosted deployments.

---

## Medium-Term Security & Cryptography (`v1.3`)
- **Keyed Pseudo-Random Pixel Scattering (PRNG LSB):** Derive a pixel permutation from a subkey so embedded bits are distributed across the carrier rather than concentrated sequentially in early rows, reducing Chi-Square detectability.
- **Optional Binary File Attachments:** Support encrypting and embedding small arbitrary files (with MIME/filename metadata inside the AES-GCM payload) in addition to UTF-8 text.
- **Distributed Rate Limiting:** Optional Redis storage backend for `slowapi` in multi-worker / horizontally scaled deployments.
- **Multi-Factor Authentication (TOTP):** Optional RFC 6238 2FA for user accounts.

---

## Long-Term Research (`v2.0`)
- **Adaptive / Edge-Aware Steganography:** Embed bits preferentially in high-variance texture regions to improve statistical stealth.
- **Optional Client-Side Zero-Knowledge Encryption Mode:** Perform Scrypt + AES-256-GCM in WebAssembly/WebCrypto in the browser so plaintext and passphrases never leave the client device.
- **Auditable Key Rotation & Admin Governance Tools:** Optional role-based audit export and anomaly alerting.
