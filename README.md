# StegoVault

[![CI](https://github.com/roydisha731-glitch/Stegovault/actions/workflows/ci.yml/badge.svg)](https://github.com/roydisha731-glitch/Stegovault/actions/workflows/ci.yml)
![Python 3.12+](https://img.shields.io/badge/python-3.12%2B-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-ASGI-009688)
![React 19 + Vite](https://img.shields.io/badge/React-19%20%2B%20Vite-646CFF)
![Crypto: AES-256-GCM + Scrypt v2](https://img.shields.io/badge/crypto-AES--256--GCM%20%2B%20Scrypt%20v2-D4A83F)

**StegoVault** is an authenticated cryptographic image steganography platform combining **AES-256-GCM authenticated encryption**, **OWASP-aligned Scrypt v2 key derivation**, and **lossless RGB Least Significant Bit (LSB) embedding**. Sensitive payloads are encrypted in volatile RAM before being concealed inside PNG/BMP carrier images, protected by Argon2id authentication, `HttpOnly` JWT session cookies, CSRF origin verification, bounded crypto concurrency, proxy-safe rate limiting, and per-user audit logging.

---

## Table of Contents

- [Key Features](#key-features)
- [Screenshots](#screenshots)
- [System Architecture](#system-architecture)
- [Cryptography & Steganography Specifications](#cryptography--steganography-specifications)
- [Installation & Local Setup](#installation--local-setup)
- [Configuration Reference](#configuration-reference)
- [Usage](#usage)
- [REST API Overview](#rest-api-overview)
- [Testing & Verification](#testing--verification)
- [Deployment Readiness](#deployment-readiness)
- [Known Limitations](#known-limitations)
- [Troubleshooting](#troubleshooting)
- [Documentation & Community](#documentation--community)
- [License](#license)

---

## Key Features

- **Zero-Persistence In-Memory Processing:** Uploaded images, passphrases, plaintext messages, and generated stego carriers are processed strictly in volatile memory (`io.BytesIO`) and are never written to disk or logged.
- **Authenticated Encryption (v2 Default + v1 Backward Compatibility):** AES-256-GCM with fresh 12-byte random nonces, 16-byte authentication tags, and AAD header/KDF binding. New encodings use OWASP-aligned Scrypt v2 (`N = 2^17 = 131,072`, `r = 8`, `p = 1`, ~128 MiB RAM); previously encoded v1 (`N = 2^14 = 16,384`) images decode seamlessly.
- **Passphrase Policy:** Newly encoded messages require a minimum **12-character** passphrase; decoding remains compatible with shorter passphrases used on existing images.
- **Lossless LSB Embedding:** Embeds an 8-byte magic header (`STEGOV01`), 4-byte big-endian payload length, and encrypted payload into the 0th bit of R, G, and B channels (3 bits/pixel). Alpha transparency channels in RGBA images are left unmodified.
- **Image Analysis & Fidelity Engine (`POST /api/stego/analyze`):** Computes carrier capacity, payload presence, Shannon entropy, RGB LSB 0/1 ratios, adjacent-pair Chi-Square statistics, 256-bin R/G/B histograms, and optional original-vs-stego MSE/PSNR fidelity metrics.
- **Hardened Authentication & Audit Trail:** Argon2id password hashing (`m = 65,536 KiB`, `t = 3`, `p = 4`) with constant-time dummy verification on unknown emails, `HttpOnly` JWT cookies, Origin/Referer CSRF verification, and per-user chronological audit logs (`users` and `audit_logs` tables managed via Alembic).
- **Resource & DoS Protection:** 64 KiB chunked streaming upload size caps (15 MB max), PNG/BMP magic-byte validation, pre-load dimension (`4096×4096 px`) and pixel (`25 MP`) limits, worker-thread offloading, bounded Scrypt concurrency (`HTTP 503` backpressure), and proxy-safe `slowapi` rate limiting.

---

## Screenshots

*Genuine screenshots captured directly from the running StegoVault application.*

### Overview & Security Boot Sequence
| Home Dashboard (Desktop) | Security Boot Sequence |
| :---: | :---: |
| ![StegoVault Home Dashboard](docs/screenshots/home-desktop.png) | ![StegoVault Boot Sequence](docs/screenshots/splash-desktop.png) |

### Encoding, Extraction & Audit History
| Hide Secret Data (AES-256-GCM + LSB) | Extract & Verify Secret Data |
| :---: | :---: |
| ![StegoVault Hide Data](docs/screenshots/hide-data-desktop.png) | ![StegoVault Extract Data](docs/screenshots/extract-data-desktop.png) |

| Operation History (Audit Trail) | Responsive Mobile View (390px) |
| :---: | :---: |
| ![StegoVault Operation History](docs/screenshots/history-desktop.png) | ![StegoVault Mobile Home](docs/screenshots/home-mobile.png) |

---

## System Architecture

```mermaid
flowchart LR
    Browser["Browser SPA<br/>React 19 + Vite + Tailwind CSS"]
    Proxy["Reverse Proxy / Vite Dev Proxy<br/>TLS + /api routing"]
    API["FastAPI Backend<br/>CSRF + Headers + slowapi"]
    Pool["Worker Threadpool +<br/>Bounded Crypto Semaphore"]
    Crypto["Crypto & Stego Engine<br/>Scrypt v2 + AES-256-GCM + LSB"]
    Auth["Auth & Audit Services<br/>Argon2id + HttpOnly JWT"]
    DB[("SQLite (Dev) /<br/>PostgreSQL (Prod)")]

    Browser <-->|"HTTPS + HttpOnly Cookie"| Proxy
    Proxy <-->|"/api/*"| API
    API --> Auth
    API --> Pool
    Pool --> Crypto
    Auth <-->|"SQLAlchemy + Alembic"| DB
    Crypto -.->|"Volatile RAM Only<br/>(Zero Disk Persistence)"| API
```

### Repository Structure

```text
stegovault/
├── .github/                      # CI workflow, issue templates, PR template, Dependabot
├── backend/
│   ├── alembic/                  # Database migrations (users, audit_logs)
│   ├── app/
│   │   ├── api/                  # FastAPI routers & auth dependencies
│   │   │   └── endpoints/        # auth.py, stego.py, audit.py, health.py
│   │   ├── core/                 # config.py, concurrency.py, database.py, rate_limit.py, security.py
│   │   ├── models/               # SQLAlchemy ORM models (User, AuditLog)
│   │   ├── schemas/              # Pydantic request/response schemas
│   │   └── services/             # encryption.py, steganography.py, analysis.py, auth.py, audit.py
│   ├── tests/                    # Pytest suite (95 automated tests)
│   ├── requirements.txt          # Runtime dependencies
│   └── requirements-dev.txt      # Development & test dependencies
├── frontend/
│   ├── public/                   # Static icons & brand assets
│   └── src/
│       ├── components/           # Sidebar, TopBar, SplashScreen, StegoVaultLogo, ImageDropzone, ProtectedRoute
│       ├── context/              # AuthContext (HttpOnly cookie session state)
│       ├── pages/                # HomePage, EncodePage, DecodePage, HistoryPage, DocsPage, LoginPage, RegisterPage
│       └── services/             # api.js (Fetch client with credentials)
└── docs/                         # Architecture, threat model, API, security, deployment & screenshots
```

---

## Cryptography & Steganography Specifications

| Layer | Implementation |
| :--- | :--- |
| **Symmetric Encryption** | AES-256-GCM (256-bit key, 12-byte random nonce via `os.urandom`, 16-byte authentication tag) |
| **Key Derivation (v2 Default)** | Scrypt `N = 2^17 (131,072)`, `r = 8`, `p = 1`, 16-byte random salt (~128 MiB RAM); AAD binds `SVCR + 0x02 + log2_n + r + p + salt` (52 B overhead) |
| **Backward Compatibility (v1)** | Transparently decodes legacy v1 (`0x01`, `N = 2^14`, `r = 8`, `p = 1`, AAD `SVCR + 0x01`, 49 B overhead) and short legacy passphrases |
| **Account Password Hashing** | Argon2id (`memory_cost = 65,536 KiB`, `time_cost = 3`, `parallelism = 4`, 16 B salt, 32 B hash) with constant-time dummy verification for unknown emails |
| **Steganographic Container** | `STEGOV01` (8 B) + big-endian `uint32` length (4 B) + encrypted payload embedded at 3 bits/pixel across RGB LSBs (RGBA alpha untouched) |
| **Database Schema** | `users` (`id`, `email`, `password_hash`, `role`, `is_active`, `created_at`, `updated_at`) and `audit_logs` (`id`, `user_id`, `action`, `status`, `timestamp`, `ip_address`, `user_agent`, `details`) |

---

## Installation & Local Setup

### Prerequisites
- **Python** 3.12+ (tested on Python 3.12 and 3.14)
- **Node.js** 18+ (Node 20 LTS recommended) and `npm`
- **PostgreSQL** (recommended for production) or **SQLite** (default for local development)

### 1. Clone the Repository
```bash
git clone https://github.com/roydisha731-glitch/Stegovault.git
cd Stegovault
```

### 2. Backend Setup
```bash
cd backend
python -m venv .venv

# Activate virtual environment:
# Windows (PowerShell):
.\.venv\Scripts\Activate.ps1
# macOS / Linux:
# source .venv/bin/activate

pip install --upgrade pip
pip install -r requirements-dev.txt
```

Create `backend/.env` for local development (see `backend/.env.example` for production settings):
```ini
ENVIRONMENT=development
DATABASE_URL=sqlite:///./stegovault.db
AUTH_SECRET_KEY=replace-with-a-random-local-dev-secret-at-least-32-chars
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
COOKIE_SECURE=false
COOKIE_SAMESITE=lax
```

Run Alembic database migrations and start FastAPI:
```bash
python -m alembic upgrade head
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Verify the backend health endpoint:
```bash
curl http://127.0.0.1:8000/api/health
# Expected: {"status":"ok"}
```

### 3. Frontend Setup
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```

Open `http://127.0.0.1:5173` (or `http://localhost:5173`) in your browser. Vite binds to `127.0.0.1:5173` by default (override via `VITE_HOST` only if intentionally needed) and proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## Configuration Reference

`backend/app/core/config.py` automatically loads `backend/.env` without overriding explicit process environment variables.

| Variable | Default | Description |
| :--- | :--- | :--- |
| `ENVIRONMENT` | `development` | `development` or `production`. Production enforces fail-fast startup security validation. |
| `DATABASE_URL` | `sqlite:///./stegovault.db` | SQLAlchemy connection URI (PostgreSQL recommended in production). |
| `AUTH_SECRET_KEY` | Dev fallback | JWT signing secret. **Must be `>= 32` random chars and non-default in production.** |
| `AUTH_TOKEN_EXPIRE_MINUTES` | `1440` | JWT session lifetime in minutes (24 hours). |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Explicit comma-separated allowed origins (wildcard `*` forbidden in production). |
| `COOKIE_SECURE` | `false` | **Must be `true` in production** (requires HTTPS). |
| `COOKIE_SAMESITE` | `lax` | `lax`, `strict`, or `none` (`none` requires `COOKIE_SECURE=true`). |
| `CSRF_PROTECTION_ENABLED` | `true` | Verifies `Origin`/`Referer` on cookie-authenticated state-changing requests. |
| `TRUST_PROXY_HEADERS` | `false` | Keep `false` unless behind a trusted reverse proxy. |
| `TRUSTED_PROXIES` | `127.0.0.1,::1` | Direct peer IPs allowed to supply `X-Forwarded-For` when proxy trust is enabled. |
| `MAX_CONCURRENT_CRYPTO_OPS` | `2` | Max simultaneous Scrypt v2 (~128 MiB each) operations per worker process. |
| `CRYPTO_ACQUIRE_TIMEOUT_SECONDS` | `10.0` | Timeout before returning `HTTP 503` when crypto slots are saturated. |
| `MIN_ENCODE_PASSPHRASE_LENGTH` | `12` | Minimum passphrase length enforced on newly encoded messages. |
| `ENABLE_API_DOCS` | `true` (dev) / `false` (prod) | Controls exposure of `/docs`, `/redoc`, and `/openapi.json`. |
| `MAX_FILE_SIZE_BYTES` | `15728640` | Maximum uploaded carrier size (15 MB, stream-enforced). |
| `MAX_IMAGE_DIMENSION` | `4096` | Maximum image width or height in pixels (checked before pixel decode). |
| `MAX_IMAGE_PIXELS` | `25000000` | Pillow decompression bomb pixel ceiling (25 MP). |
| `MAX_MESSAGE_BYTES` | `5242880` | Maximum UTF-8 secret message size (5 MB). |

Frontend variables (`frontend/.env.example`):
- `VITE_API_BASE_URL` (default `/api`)
- `VITE_BACKEND_URL` (Vite dev proxy target, default `http://127.0.0.1:8000`)
- `VITE_HOST` (optional Vite dev bind host; defaults to `127.0.0.1`)

---

## Usage

1. **Register / Sign In:** Create an account (8–128 chars, at least one letter and one number/symbol). Sessions use signed `HttpOnly` cookies.
2. **Hide Data (`/encode`):** Upload a PNG, BMP, or JPEG carrier (JPEGs are converted losslessly to PNG in the browser), check live carrier capacity, enter your message and a **12+ character** encryption passphrase, and download the generated stego PNG.
3. **Extract Data (`/decode`):** Upload a StegoVault PNG/BMP carrier and enter the original passphrase (supports both v2 and legacy v1 payloads). AES-256-GCM verifies integrity before returning the plaintext.
4. **History (`/history`):** Review your chronological audit trail and operation summary counters.
5. **Docs (`/docs`):** Browse the in-app architecture, cryptography, API, and security reference.

---

## REST API Overview

| Method | Endpoint | Auth | Rate Limit | Description |
| :--- | :--- | :---: | :---: | :--- |
| `GET` | `/api/health` | Public | — | Health check (`{"status": "ok"}`) |
| `POST` | `/api/auth/register` | Public | `5/min` | Register account (Argon2id) & set session cookie |
| `POST` | `/api/auth/login` | Public | `5/min` | Authenticate credentials & set session cookie |
| `POST` | `/api/auth/logout` | Public | — | Clear session cookie (even if expired) |
| `GET` | `/api/auth/me` | Protected | — | Retrieve active user profile |
| `POST` | `/api/stego/encode` | Protected | `10/min` | Encrypt (Scrypt v2 + AES-256-GCM) & embed LSB |
| `POST` | `/api/stego/decode` | Protected | `10/min` | Extract LSB & decrypt (v2 and legacy v1) |
| `POST` | `/api/stego/analyze` | Protected | `20/min` | Capacity, entropy, Chi-Square, LSB stats & MSE/PSNR |
| `GET` | `/api/audit/` | Protected | — | Paginated audit history for current user |
| `GET` | `/api/audit/summary` | Protected | — | Operation summary statistics for current user |

Full request/response contracts are documented in [docs/api.md](docs/api.md).

---

## Testing & Verification

### Backend Automated Test Suite (95 Tests)
```bash
cd backend
python -m pytest -v
```
Covers LSB steganography (13), AES-GCM & Scrypt encryption (14), image analysis & MSE/PSNR fidelity (7), REST API contracts (12), authentication (12), audit isolation (4), rate limiting (4), upload/input security (8), and security hardening regressions including Scrypt v2/v1 compatibility, 12-char passphrase policy, 503 concurrency backpressure, XFF spoofing defense, CSRF, timing mitigation, and production fail-fast checks (21).

### Frontend Lint, Audit & Build
```bash
cd frontend
npm run lint
npm run build
npm audit
```

---

## Deployment Readiness

For production deployments (FastAPI + Uvicorn/Gunicorn, PostgreSQL + Alembic, Nginx/Caddy HTTPS reverse proxy, memory sizing for Scrypt v2, and security checklists), see:
- [Production Deployment Guide](docs/deployment.md)
- [Production Launch Checklist](docs/production-checklist.md)

---

## Known Limitations

- **Statistical Steganalysis:** Standard sequential LSB embedding is visually imperceptible (`PSNR > 50 dB` for typical payloads) but can exhibit statistical artifacts (such as adjacent-pair Chi-Square anomalies) at high payload utilization. Encryption ensures message confidentiality even if payload presence is suspected.
- **Lossy Recompression & Resizing:** Re-saving a stego image as JPEG, resizing it, or uploading it to platforms that transcode images will destroy the embedded LSB bitstream. Always transmit StegoVault outputs losslessly (PNG/BMP).
- **In-Memory Rate Limiting:** `slowapi` uses in-memory storage per worker process; multi-worker production setups should consider a shared Redis rate-limit store (tracked in [ROADMAP.md](ROADMAP.md)).
- **Server-Side Encryption Execution:** Encryption currently runs in volatile RAM on the backend API over HTTPS rather than client-side WebAssembly/WebCrypto (client-side zero-knowledge mode is on the roadmap).

---

## Troubleshooting

| Issue | Likely Cause | Fix |
| :--- | :--- | :--- |
| `502 Bad Gateway` on `/api/*` | FastAPI backend is not running on port `8000`. | Start `python -m uvicorn app.main:app --host 127.0.0.1 --port 8000` in `backend/`. |
| `400` passphrase error on Encode | Passphrase is shorter than 12 characters. | Use a passphrase of at least 12 characters (legacy images with shorter passphrases still work on Decode). |
| `403 CSRF validation failed` | Request `Origin` is not in `CORS_ORIGINS`. | Add your frontend origin to `CORS_ORIGINS` in `backend/.env`. |
| `503 Service Unavailable` on Encode/Decode | Concurrent Scrypt v2 slots are saturated. | Retry after a few seconds or adjust `MAX_CONCURRENT_CRYPTO_OPS` based on available RAM (~128 MiB/op). |
| Backend refuses to start in production | Insecure production configuration caught by `validate_runtime_security()`. | Set a 32+ char random `AUTH_SECRET_KEY`, explicit `CORS_ORIGINS` (no `*`), and `COOKIE_SECURE=true`. |
| `401 Unauthorized` after login in production | `COOKIE_SECURE=true` accessed over plain HTTP. | Serve behind HTTPS/TLS termination. |

---

## Documentation & Community

- [Architecture Overview](docs/architecture.md) | [Security Architecture](docs/security.md) | [Threat Model](docs/threat-model.md)
- [REST API Reference](docs/api.md) | [Steganography Spec](docs/steganography.md) | [Steganalysis & Fidelity](docs/steganalysis.md)
- [Deployment Guide](docs/deployment.md) | [Production Checklist](docs/production-checklist.md) | [Testing Guide](docs/testing.md)
- [Security Policy](SECURITY.md) | [Contributing Guide](CONTRIBUTING.md) | [Code of Conduct](CODE_OF_CONDUCT.md) | [Roadmap](ROADMAP.md)

---

## License

License terms have not been published yet (`LICENSE` file pending maintainer decision). All rights reserved until a license is explicitly added.