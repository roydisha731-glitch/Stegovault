# StegoVault Production Deployment Checklist

Use this checklist to verify operational readiness before launching StegoVault to public users.

---

## Pre-Deployment Verification

- [ ] **Frontend build passes:** `npm run build` succeeds without syntax or bundling errors.
- [ ] **Backend starts:** FastAPI starts cleanly under production ASGI without `--reload`.
- [ ] **PostgreSQL configured:** Target PostgreSQL instance is online, accessible, and backed up.
- [ ] **Environment variables configured:** `.env` exists in backend and frontend with production values.
- [ ] **Secrets generated:** `AUTH_SECRET_KEY` is a cryptographically strong 64-character random string.
- [ ] **CORS restricted:** `CORS_ORIGINS` strictly specifies the production frontend domain(s) without `*`.
- [ ] **Secure cookies & CSRF enabled:** `COOKIE_SECURE=true` and `CSRF_PROTECTION_ENABLED=true` are set for production.
- [ ] **API docs disabled:** `ENABLE_API_DOCS=false` so `/docs` and `/redoc` are not publicly exposed.
- [ ] **HTTPS enabled:** Valid TLS certificate installed on ingress/reverse proxy (Nginx, Caddy, Cloudflare).
- [ ] **Proxy trust & rate limiting configured:** `TRUST_PROXY_HEADERS=true` and exact `TRUSTED_PROXIES` IPs set when behind a reverse proxy; `slowapi` rate limits active.
- [ ] **Scrypt v2 concurrency sized to RAM:** `MAX_CONCURRENT_CRYPTO_OPS` × worker count fits safely within server RAM (~128 MiB per active derivation).
- [ ] **Passphrase & upload limits enabled:** `MIN_ENCODE_PASSPHRASE_LENGTH=12`; ingress `client_max_body_size` and backend `MAX_FILE_SIZE_BYTES` aligned (15 MB).
- [ ] **Database migrations ready:** `python -m alembic upgrade head` applied to production PostgreSQL (`edbeadb19233`).

---

## Post-Deployment Functional Verification

- [ ] **Health endpoint:** `GET /api/health` returns `{"status":"ok"}` with HTTP 200.
- [ ] **Register works:** New account registration creates a user, hashes password with Argon2id, and sets session cookie.
- [ ] **Login works:** Existing user authenticates with email and password, receiving HttpOnly session cookie.
- [ ] **Logout works:** Session cookie is cleared and invalidated upon logout.
- [ ] **Encode works:** Upload carrier PNG + secret text + passphrase $\to$ returns valid stego PNG.
- [ ] **Decode works:** Upload stego PNG + passphrase $\to$ extracts and decrypts plaintext message.
- [ ] **Analyze works:** Upload stego image $\to$ returns payload detection, Shannon entropy, Chi-square metric, and pixel histograms.
- [ ] **History works:** Protected history dashboard shows all user operations with timestamps and statuses.
- [ ] **Audit logging works:** Events (LOGIN, LOGOUT, REGISTER, ENCODE, DECODE, ANALYZE) recorded without leaking sensitive contents.
- [ ] **Zero sensitive data in logs:** Confirmed logs contain no passwords, hashes, keys, tokens, or confidential messages.
