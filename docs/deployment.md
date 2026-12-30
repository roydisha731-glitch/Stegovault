# StegoVault Production Deployment Guide

This document specifies the architecture, dependencies, security prerequisites, and configuration procedures for deploying **StegoVault** to a public production environment.

---

## 1. Architecture Overview

StegoVault is a decoupled, modern cybersecurity web application comprising:
- **Client (Frontend):** React 19 Single Page Application built with Vite and Tailwind CSS.
- **API Server (Backend):** FastAPI ASGI application running under Uvicorn/Gunicorn.
- **Relational Database:** PostgreSQL 15+ (production) with SQLAlchemy ORM and Alembic migrations.
- **Reverse Proxy / Ingress:** Nginx, Caddy, AWS ALB, or Cloudflare handling TLS/HTTPS termination.

```
       [ Client HTTPS Browser ]
                 │
                 ▼
       [ Ingress / Reverse Proxy (Nginx/TLS) ]
         ├── /api/*  ──────►  [ FastAPI / Uvicorn ASGI ]
         └── /*      ──────►  [ Static Frontend SPA Assets ]
                                        │
                                        ▼
                             [ PostgreSQL 15+ DB ]
```

---

## 2. Server & Runtime Requirements

### Frontend Requirements
- **Node.js:** v18.0.0 or higher (v20+ LTS recommended)
- **Package Manager:** `npm` v9+
- **Build Output:** Static HTML, JavaScript, and CSS bundle (`frontend/dist/`)
- **Hosting Options:** Nginx, Caddy, AWS S3 + CloudFront, Cloudflare Pages, Vercel, or Netlify.

### Backend Requirements
- **Python:** 3.12+ (64-bit; tested on Python 3.12 and 3.14)
- **ASGI Server:** Uvicorn (`uvicorn[standard]`, included in `requirements.txt`) or Gunicorn with Uvicorn workers (install `gunicorn` separately on Linux if desired).
- **Process Manager:** Systemd, Docker, or Supervisord.
- **System Memory:** Size RAM for OWASP Scrypt v2 (`N=2^17`, ~128 MiB per active encode/decode). Formula: `workers × MAX_CONCURRENT_CRYPTO_OPS × 128 MiB + ~512 MiB` baseline (e.g., 2 workers × 2 concurrent ops = ~1 GB minimum, 2 GB+ recommended).

### PostgreSQL Database Requirements
- **Version:** PostgreSQL 14 or higher (PostgreSQL 16 recommended)
- **Extensions:** Standard procedural language (`plpgsql`)
- **Connection Pooling:** 10–20 connections per API worker.

---

## 3. Production Environment Variables

### Backend Configuration (`backend/.env`)

| Variable | Type | Default / Example | Description |
|---|---|---|---|
| `ENVIRONMENT` | string | `production` | Enables production fail-fast startup checks and HSTS. |
| `DATABASE_URL` | string | `postgresql://user:pass@host:5432/db` | PostgreSQL connection string (`psycopg2-binary` driver). |
| `AUTH_SECRET_KEY` | string | *(64-char random hex)* | JWT signing key. **Startup fails in production if default or `< 32` chars.** |
| `AUTH_TOKEN_EXPIRE_MINUTES`| integer | `1440` (24 hours) | JWT session lifetime. |
| `CORS_ORIGINS` | string | `https://stegovault.example.com` | Explicit comma-separated frontend origins. **Wildcard `*` rejected in production.** |
| `COOKIE_SECURE` | boolean | `true` | Enforces `Secure` flag on cookies. **Must be `true` in production.** |
| `COOKIE_SAMESITE` | string | `lax` | `lax`, `strict`, or `none` (`none` requires `COOKIE_SECURE=true`). |
| `CSRF_PROTECTION_ENABLED` | boolean | `true` | Verifies `Origin`/`Referer` on cookie-authenticated mutations. |
| `ENABLE_API_DOCS` | boolean | `false` (prod) / `true` (dev) | Controls exposure of `/docs`, `/redoc`, and `/openapi.json`. |
| `TRUST_PROXY_HEADERS` | boolean | `false` | Enable **only** behind a trusted reverse proxy so `X-Forwarded-For` cannot be spoofed. |
| `TRUSTED_PROXIES` | string | `127.0.0.1,::1` | Comma-separated direct proxy IPs allowed to supply `X-Forwarded-For`. |
| `MAX_CONCURRENT_CRYPTO_OPS` | integer | `2` | Max simultaneous Scrypt v2 (~128 MiB each) operations per worker. |
| `CRYPTO_ACQUIRE_TIMEOUT_SECONDS` | float | `10.0` | Timeout before returning `HTTP 503` when crypto slots are saturated. |
| `MIN_ENCODE_PASSPHRASE_LENGTH` | integer | `12` | Minimum passphrase length enforced on newly encoded messages. |
| `RATE_LIMIT_LOGIN` | string | `5/minute` | Rate limit for `/api/auth/login`. |
| `RATE_LIMIT_REGISTER` | string | `5/minute` | Rate limit for `/api/auth/register`. |
| `RATE_LIMIT_ENCODE` | string | `10/minute` | Rate limit for `/api/stego/encode`. |
| `RATE_LIMIT_DECODE` | string | `10/minute` | Rate limit for `/api/stego/decode`. |
| `RATE_LIMIT_ANALYZE` | string | `20/minute` | Rate limit for `/api/stego/analyze`. |
| `MAX_FILE_SIZE_BYTES` | integer | `15728640` (15 MB) | Maximum carrier upload size (stream-enforced). |
| `MAX_IMAGE_DIMENSION` | integer | `4096` | Max allowable width and height in pixels (checked pre-load). |
| `MAX_IMAGE_PIXELS` | integer | `25000000` (25 MP) | Decompression bomb protection threshold. |
| `MAX_MESSAGE_BYTES` | integer | `5242880` (5 MB) | Maximum UTF-8 secret message size. |

### Frontend Configuration (`frontend/.env.production`)

| Variable | Default / Example | Description |
|---|---|---|
| `VITE_API_BASE_URL` | `/api` | Base path for API requests. Set to `/api` when reverse-proxied on the same domain, or `https://api.domain.com/api` if decoupled. |

---

## 4. Database Setup & Migrations

Before launching the backend, run Alembic migrations against the production PostgreSQL database:

```bash
cd backend

# Ensure DATABASE_URL is set in environment or backend/.env
export DATABASE_URL="postgresql://stegouser:REPLACE_WITH_STRONG_PASSWORD@dbhost:5432/stegovault_db"

# Execute all pending migrations to head
python -m alembic upgrade head

# Verify current revision
python -m alembic current
```

Expected revision: `edbeadb19233 (head)`.

---

## 5. Backend Production ASGI Startup

Do **NOT** use `--reload` in production, and bind directly to loopback (`127.0.0.1`) behind Nginx/Caddy so clients cannot bypass the reverse proxy. Only pass your exact proxy IP to `--forwarded-allow-ips` (never `"*"` on a publicly reachable socket):

### Option A: Direct Uvicorn (Single/Multi-Worker)
```bash
cd backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 2 --proxy-headers --forwarded-allow-ips "127.0.0.1"
```

### Option B: Gunicorn with Uvicorn Workers (Linux VMs; requires `pip install gunicorn`)
```bash
cd backend
gunicorn app.main:app \
    --workers 2 \
    --worker-class uvicorn.workers.UvicornWorker \
    --bind 127.0.0.1:8000 \
    --access-logfile - \
    --error-logfile - \
    --forwarded-allow-ips "127.0.0.1"
```

### Systemd Service Unit Example (`/etc/systemd/system/stegovault-backend.service`)
```ini
[Unit]
Description=StegoVault FastAPI Backend
After=network.target postgresql.service

[Service]
Type=simple
User=stegouser
WorkingDirectory=/opt/stegovault/backend
EnvironmentFile=/opt/stegovault/backend/.env
ExecStart=/opt/stegovault/venv/bin/uvicorn app.main:app --host 127.0.0.1 --port 8000 --workers 4 --proxy-headers
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

---

## 6. Frontend Production Build & Hosting

Compile the optimized static bundle:

```bash
cd frontend
npm install --frozen-lockfile
npm run build
```

The resulting assets in `frontend/dist/` are static files ready to be served by any web server.

### Nginx Single-Domain Reverse Proxy Configuration Example

```nginx
server {
    listen 80;
    server_name stegovault.example.com;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name stegovault.example.com;

    # SSL Certificates (Let's Encrypt / Certbot)
    ssl_certificate /etc/letsencrypt/live/stegovault.example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/stegovault.example.com/privkey.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # Client upload limit (must match MAX_FILE_SIZE_BYTES: 15MB)
    client_max_body_size 20M;

    # Static Frontend SPA
    root /var/www/stegovault/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    # API Reverse Proxy
    location /api/ {
        proxy_pass http://127.0.0.1:8000/api/;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

---

## 7. Security Architecture & Controls

1. **HTTPS Enforcement:** Production requires TLS termination. With `COOKIE_SECURE=true`, browsers will reject session cookies over plain HTTP.
2. **HSTS:** When `ENVIRONMENT=production`, the backend injects `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
3. **CORS:** Only configured origins in `CORS_ORIGINS` are accepted. Wildcards (`*`) are disallowed because authentication uses credentialed cookies (`supports_credentials=True`).
4. **Rate Limiting:** `slowapi` enforces per-IP sliding window request limits on login, registration, and cryptographic endpoints.
5. **Memory Safety & Upload Isolation:** Uploaded images are validated via file signatures (magic bytes) and loaded strictly into volatile memory (`io.BytesIO`). No temporary files are persisted to the server filesystem.
6. **Zero-Log Confidentiality Policy:** Passwords, password hashes, encryption passphrases, AES keys, plaintext messages, and decrypted text are strictly excluded from audit logs and application traces.

---

## 8. Health Verification

To verify production deployment health:
```bash
curl -i https://stegovault.example.com/api/health
```
Expected output:
```http
HTTP/2 200
content-type: application/json

{"status":"ok"}
```

---

## 9. Troubleshooting

| Symptom | Cause | Solution |
|---|---|---|
| `502 Bad Gateway` on `/api/*` | Backend process is stopped or crashed. | Check `systemctl status stegovault-backend` or Uvicorn logs. |
| `401 Unauthorized` on all endpoints after login | `COOKIE_SECURE=true` over plain HTTP, or cross-domain `SameSite` mismatch. | Ensure HTTPS is enabled and `COOKIE_SECURE=true`. For cross-domain, set `COOKIE_SAMESITE=none`. |
| `413 Content Too Large` on upload | File exceeds 15 MB or Nginx `client_max_body_size` is too low. | Adjust `client_max_body_size 20M;` in Nginx and check `MAX_FILE_SIZE_BYTES`. |
| `OperationalError: connection refused` on DB | PostgreSQL is unreachable or credentials invalid. | Verify `DATABASE_URL`, PostgreSQL service status, and `pg_hba.conf` network access. |
| Rate limit triggers immediately | Proxy IP is not forwarded. | Ensure Nginx sets `X-Forwarded-For` and Uvicorn uses `--proxy-headers`. |
