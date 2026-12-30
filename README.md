# StegoVault

**StegoVault** is an authenticated image steganography platform combining **AES-256-GCM authenticated encryption**, **OWASP-aligned Scrypt key derivation**, and **lossless RGB Least Significant Bit (LSB) embedding**. Sensitive payloads are encrypted in volatile RAM before being concealed inside PNG/BMP carrier images, protected by Argon2id authentication, HttpOnly JWT sessions, CSRF verification, endpoint rate limiting, and per-user audit logging.

---

## Key Features

- **Zero-Persistence In-Memory Processing**: Uploaded images, passphrases, plaintext messages, and generated stego carriers are processed strictly in volatile memory (`io.BytesIO`) and are never written to disk or logged.
- **Authenticated Cryptography (v2 Default + v1 Backward Compatibility)**:
  - **Cipher**: AES-256-GCM (12-byte random nonce, 16-byte authentication tag, header/KDF metadata bound via AAD).
  - **Key Derivation**: Scrypt v2 (`N = 2^17 = 131,072`, `r = 8`, `p = 1`, 16-byte random salt, ~128 MiB RAM) for all newly encoded messages, with full backward-compatible decoding for legacy v1 (`N = 2^14 = 16,384`) images.
  - **Passphrase Policy**: New encodings require a minimum **12-character** passphrase; decoding remains compatible with previously encoded images using shorter passphrases.
- **Lossless LSB Embedding**: Embeds an 8-byte magic header (`STEGOV01`), 4-byte big-endian payload length, and encrypted payload into the least significant bit of R, G, and B channels (3 bits/pixel). Alpha channels in RGBA images are preserved unmodified.
- **Image Analysis & Fidelity Engine (`POST /api/stego/analyze`)**:
  - Structural metrics (dimensions, color mode, file size, usable byte capacity, StegoVault payload detection).
  - Statistical indicators: Shannon entropy (`Image.entropy()`), RGB LSB 0/1 bit-ratio distribution, adjacent-pair Chi-Square ($\chi^2$) statistic, and per-channel 256-bin RGB histograms.
  - Optional cover-vs-stego comparison computing Mean Squared Error (MSE) and Peak Signal-to-Noise Ratio (PSNR).
- **Hardened Authentication & Audit Trail**:
  - Argon2id password hashing (`memory_cost=65536 KiB`, `time_cost=3`, `parallelism=4`) with constant-time dummy verification on unknown emails.
  - Signed JWTs stored in `HttpOnly` cookies, Origin/Referer CSRF verification, and per-user chronological audit logs (`users` and `audit_logs` tables managed via Alembic).
- **Resource & DoS Protection**:
  - Chunked streaming upload size enforcement (15 MB max), magic-byte validation (`PNG` / `BMP`), and pre-load dimension/pixel bounds (4096×4096 px, 25 MP) before Pillow pixel allocation.
  - Bounded cryptographic concurrency semaphore (`MAX_CONCURRENT_CRYPTO_OPS`, returning HTTP 503 under saturation) with worker-thread offloading so CPU/memory-heavy operations never block the FastAPI event loop or exhaust RAM.
  - Proxy-aware rate limiting (`slowapi`) that ignores untrusted `X-Forwarded-For` headers by default.

---

## Architecture

```text
stegovault/
├── backend/
│   ├── alembic/                  # Database migrations (users, audit_logs)
│   ├── app/
│   │   ├── api/                  # FastAPI routers & auth dependencies
│   │   │   └── endpoints/        # auth.py, stego.py, audit.py, health.py
│   │   ├── core/                 # config.py, concurrency.py, database.py, rate_limit.py, security.py
│   │   ├── models/               # SQLAlchemy ORM models (User, AuditLog)
│   │   ├── schemas/              # Pydantic request/response schemas
│   │   └── services/             # encryption.py, steganography.py, analysis.py, auth.py, audit.py
│   ├── tests/                    # Pytest suite (95 tests)
│   ├── requirements.txt          # Runtime dependencies
│   └── requirements-dev.txt      # Development & test dependencies
├── frontend/
│   ├── public/                   # Static icons & brand assets
│   └── src/
│       ├── components/           # Sidebar, TopBar, SplashScreen, StegoVaultLogo, ImageDropzone, ProtectedRoute
│       ├── context/              # AuthContext (HttpOnly cookie session state)
│       ├── pages/                # HomePage, EncodePage, DecodePage, HistoryPage, DocsPage, LoginPage, RegisterPage
│       └── services/             # api.js (Fetch client with credentials)
└── docs/                         # Detailed architecture, threat model, API, and deployment guides
```

### Database Schema (Verified from `backend/app/models/` & Alembic Migrations)

- **`users`**: `id` (`VARCHAR(36)` PK), `email` (`VARCHAR(255)` unique, indexed), `password_hash` (`VARCHAR(255)` Argon2id), `role` (`VARCHAR(50)`), `is_active` (`BOOLEAN`), `created_at` (`TIMESTAMPTZ`), `updated_at` (`TIMESTAMPTZ`).
- **`audit_logs`**: `id` (`VARCHAR(36)` PK), `user_id` (`VARCHAR(36)` FK -> `users.id` `ON DELETE SET NULL`), `action` (`VARCHAR(50)`), `status` (`VARCHAR(20)`), `timestamp` (`TIMESTAMPTZ`), `ip_address` (`VARCHAR(45)`), `user_agent` (`VARCHAR(255)`), `details` (`TEXT` JSON).

---

## Prerequisites

- **Python** 3.12+ (tested on Python 3.12 and 3.14)
- **Node.js** 18+ and **npm**
- **PostgreSQL** (recommended for production) or **SQLite** (default for local development)

---

## Installation & Local Setup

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

# Install runtime dependencies (or requirements-dev.txt to include pytest/httpx)
pip install -r requirements-dev.txt
```

Create `backend/.env` for local development (copied from `backend/.env.example`):

```ini
ENVIRONMENT=development
DATABASE_URL=sqlite:///./stegovault.db
AUTH_SECRET_KEY=replace-with-a-random-local-dev-secret-at-least-32-chars
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
COOKIE_SECURE=false
COOKIE_SAMESITE=lax
```

Run database migrations and start FastAPI:

```bash
alembic upgrade head
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```

Verify the backend is healthy:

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

Open `http://localhost:5173` in your browser. In development, Vite automatically proxies `/api/*` requests to `http://127.0.0.1:8000`.

---

## Configuration Reference

`backend/app/core/config.py` automatically loads `backend/.env` without overriding explicit process environment variables.

| Variable | Default | Description |
| :--- | :--- | :--- |
| `ENVIRONMENT` | `development` | `development` or `production`. Production enforces fail-fast startup checks. |
| `DATABASE_URL` | `sqlite:///./stegovault.db` | SQLAlchemy connection URI (PostgreSQL recommended in production). |
| `AUTH_SECRET_KEY` | Dev fallback | JWT signing key. **Must be >= 32 random chars and non-default in production.** |
| `AUTH_TOKEN_EXPIRE_MINUTES` | `1440` | Session JWT lifetime in minutes (24 hours). |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed origins (wildcard `*` rejected in production). |
| `COOKIE_SECURE` | `false` | Must be `true` in production (HTTPS required). |
| `COOKIE_SAMESITE` | `lax` | `lax`, `strict`, or `none` (`none` requires `COOKIE_SECURE=true`). |
| `CSRF_PROTECTION_ENABLED` | `true` | Verifies `Origin`/`Referer` on cookie-authenticated `POST`/`PUT`/`PATCH`/`DELETE`. |
| `TRUST_PROXY_HEADERS` | `false` | Only enable when deployed behind a trusted reverse proxy. |
| `TRUSTED_PROXIES` | `127.0.0.1,::1` | Direct peer IPs allowed to supply `X-Forwarded-For` when proxy trust is enabled. |
| `MAX_CONCURRENT_CRYPTO_OPS` | `2` | Max simultaneous Scrypt v2 (~128 MiB each) operations per worker process. |
| `CRYPTO_ACQUIRE_TIMEOUT_SECONDS` | `10.0` | Wait timeout before returning `HTTP 503` when crypto slots are saturated. |
| `MIN_ENCODE_PASSPHRASE_LENGTH` | `12` | Minimum passphrase length enforced on newly encoded messages. |
| `ENABLE_API_DOCS` | `true` (dev) / `false` (prod) | Controls exposure of `/docs`, `/redoc`, and `/openapi.json`. |
| `MAX_FILE_SIZE_BYTES` | `15728640` | Maximum uploaded carrier size (15 MB). |
| `MAX_IMAGE_DIMENSION` | `4096` | Maximum image width or height in pixels. |
| `MAX_IMAGE_PIXELS` | `25000000` | Pillow decompression bomb ceiling (25 MP). |
| `MAX_MESSAGE_BYTES` | `5242880` | Maximum plaintext message size (5 MB). |

Frontend variables (`frontend/.env.production` or `frontend/.env.local`):
- `VITE_API_BASE_URL` (default `/api`)
- `VITE_BACKEND_URL` (dev Vite proxy target, default `http://127.0.0.1:8000`)

---

## Usage

1. **Register / Sign In**: Create an account (minimum 8-character password with at least one letter and one number/symbol). Session state is stored in an `HttpOnly` cookie.
2. **Hide Data (`/encode`)**:
   - Upload a PNG, BMP, or JPEG carrier image (JPEGs are converted losslessly to PNG in the browser before upload).
   - Inspect live carrier capacity fetched from `/api/stego/analyze`.
   - Enter your secret message and an encryption passphrase (**minimum 12 characters**).
   - Download the resulting lossless PNG stego carrier.
3. **Extract Data (`/decode`)**:
   - Upload a StegoVault PNG/BMP image and enter the original passphrase (supports both v2 and legacy v1 payloads).
   - AES-256-GCM verifies integrity before returning the plaintext.
4. **History (`/history`)**: Review your authenticated chronological audit trail and operation summary.
5. **Docs (`/docs`)**: Browse in-app architecture, cryptography, API, and security documentation.

---

## Testing & Verification

### Backend Automated Test Suite (95 Tests)

```bash
cd backend
python -m pytest -v
```

Suites included:
- `test_encryption.py` (14): Scrypt KDF, AES-256-GCM AEAD, nonce uniqueness, tamper detection.
- `test_steganography.py` (13): LSB RGB/RGBA encoding/decoding, capacity bounds, alpha preservation.
- `test_analysis.py` (7): Structural metrics, Shannon entropy, Chi-Square, LSB distribution, MSE/PSNR.
- `test_api.py` (12): End-to-end encode/decode/analyze/health REST API tests.
- `test_auth.py` (12): Registration, duplicate conflict, login, JWT/cookie/bearer auth, Argon2id storage.
- `test_audit.py` (4): Per-user audit log isolation, UTC timestamp ordering, summary stats.
- `test_rate_limiting.py` (4): Login, encode, decode, and analyze throttling (HTTP 429).
- `test_security.py` (8): Oversized upload 413, magic-byte spoofing, dimension limits, path traversal, error sanitization.
- `test_security_hardening.py` (21): Scrypt v2/v1 compatibility, header DoS bounds, 503 concurrency backpressure, 12-char passphrase enforcement, XFF spoofing defense, production fail-fast validation, dummy Argon2id timing defense, pre-load dimension checks, audit header truncation/resilience, registration race 409, expired-cookie logout, CSRF Origin checks, and security/cache headers.

### Frontend Lint & Production Build

```bash
cd frontend
npm run lint
npm run build
```

---

## Production Deployment

1. **Generate a strong JWT secret**: `openssl rand -hex 32` (64 hex characters).
2. **Use PostgreSQL** for `DATABASE_URL` and run `alembic upgrade head` prior to starting workers.
3. **Set production environment variables**:
   - `ENVIRONMENT=production`
   - `COOKIE_SECURE=true`
   - `CORS_ORIGINS=https://your-domain.example`
   - `ENABLE_API_DOCS=false`
   - If running behind Nginx/Caddy/ALB, set `TRUST_PROXY_HEADERS=true` and list exact proxy IP(s) in `TRUSTED_PROXIES`.
4. **Size memory for Scrypt v2 concurrency**: Each concurrent encode/decode uses ~128 MiB for Scrypt `N=2^17`. Tune `MAX_CONCURRENT_CRYPTO_OPS` and Uvicorn worker count to stay comfortably within container RAM limits.
5. **Serve over HTTPS** with Nginx/Caddy reverse-proxying `/api` to Uvicorn and serving `frontend/dist/`.

See [docs/deployment.md](docs/deployment.md) and [docs/production-checklist.md](docs/production-checklist.md) for full deployment instructions.

---

## Additional Documentation

- [Architecture Overview](docs/architecture.md)
- [Security Architecture](docs/security-architecture.md)
- [Threat Model](docs/threat-model.md)
- [Security Requirements](docs/security-requirements.md)
- [REST API Reference](docs/api.md)
- [Steganography Specification](docs/steganography.md)
- [Steganalysis & Fidelity Metrics](docs/steganalysis.md)
- [Deployment Guide](docs/deployment.md)
- [Production Checklist](docs/production-checklist.md)