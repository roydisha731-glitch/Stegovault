# StegoVault Threat Model

This document outlines the formal threat model for StegoVault, utilizing the STRIDE methodology, identifying specific attack surfaces, evaluating abuse cases, and tracking risks within a formal Risk Register.

## 1. Attack Surface Analysis

**Frontend (React/Browser):**
- Login / Registration Forms
- File Upload Interfaces (Encode/Decode/Analyze)
- Browser Storage (Cookies)
- Client-side routing and state management

**Backend (FastAPI):**
- Authentication Endpoints (`/api/auth/login`, `/api/auth/register`, `/api/auth/logout`)
- Protected Endpoints (`/api/stego/encode`, `/api/stego/decode`, `/api/stego/analyze`, `/api/audit/`)
- HTTP Middleware (CORS, Security Headers, Exception Handlers)

**File Processing (Pillow & I/O):**
- PNG Parsing & Decoding
- Magic Byte Verification
- In-memory `io.BytesIO` streams

**Database (SQLite/PostgreSQL):**
- User identity records (Argon2id hashes)
- Audit log records

**Infrastructure:**
- Environment Variables (`.env`)
- Network Transport (TLS/HTTPS)

---

## 2. STRIDE Threat Analysis

| Category | Threat Example in StegoVault Architecture | Existing Mitigation |
| :--- | :--- | :--- |
| **S**poofing | Attacker attempts to impersonate a legitimate user to access their history or decode images. | JWT tokens via `HttpOnly` cookies. Strong Argon2id password hashing. |
| **T**ampering | Attacker modifies the steganographic payload bits, ciphertext, or AES authentication tag. | AES-256-GCM authenticated encryption enforces strict integrity. Tampering raises decryption errors. |
| **R**epudiation | Malicious user denies performing an extensive number of encodes that crashed the server. | `AuditService` logs all operations mapped to the authenticated user ID. |
| **I**nformation Disclosure | Server leaks stack traces, passwords in logs, or temporary files left on disk. | Generic error mappers. Zero persistence (volatile memory processing). Passwords excluded from logs. |
| **D**enial of Service | Attacker submits a massive 10GB decompression bomb or brute-forces the login endpoint. | Pillow `MAX_IMAGE_PIXELS`, 15MB file limit, and `slowapi` rate limiting. |
| **E**levation of Privilege | Normal user attempts to read another user's audit history via IDOR. | Database queries strictly enforce `user_id == current_user.id`. |

---

## 3. Steganography-Specific Threat Model

*Note: Encryption protects confidentiality. Steganography provides concealment. Steganalysis attempts to detect structural evidence of hidden data.*

- **Malicious Cover Images**: Attacker submits an image with malformed headers meant to exploit the image parsing library. *Mitigated by strict Magic Byte verification and Pillow's chunk parsing limits.*
- **Decompression Bombs (Pixel Flooding)**: Highly compressed images that expand to consume all available RAM. *Mitigated by Pillow's `Image.DecompressionBombError` limits.*
- **Payload Corruption / Modification**: An adversary intercepting the PNG attempts to alter bits to corrupt the payload. *Mitigated by AES-GCM; decryption will outright fail rather than yield corrupted plaintext.*
- **Wrong-Password Attacks**: Continuous brute-force attempts on the decode endpoint to guess the key. *Mitigated by the Scrypt key derivation function (memory-hard) and strict rate limits (10 req/min).*
- **Capacity Abuse**: Embedding messages that are too large for the carrier, causing visible artifacting. *Mitigated by the backend strictly calculating channel capacity and rejecting oversized payloads.*
- **Statistical Steganalysis**: Attackers running Chi-Square or RS Analysis on the image. *Residual Risk: Standard LSB alters the carrier's statistical profile. High-capacity payloads are detectable. Mitigated only by user discretion to keep payloads small relative to image size.*

---

## 4. Abuse Cases

### Abuse Case 1: Brute-Force Login
- **Attacker Goal**: Gain access to a user account.
- **Attack Path**: Automated script submits thousands of passwords to `/api/auth/login`.
- **Potential Impact**: Account compromise.
- **Existing Defense**: `slowapi` restricts logins to 5 attempts per minute. Authentication returns generic 401s.
- **Detection**: Audit logs show repeated `RATE_LIMITED_LOGIN` failures.
- **Remaining Risk**: Low. Distributed brute-force attacks across many IP addresses might still bypass IP-based limits.

### Abuse Case 2: Decompression Bomb Upload
- **Attacker Goal**: Crash the backend server (OOM Error).
- **Attack Path**: Submits a heavily compressed 10MB PNG that decompresses to 100,000x100,000 pixels at `/api/stego/encode`.
- **Potential Impact**: Denial of Service for all users.
- **Existing Defense**: Content length validation (15MB). Pillow limits total pixels to 25,000,000.
- **Detection**: Audit logs record `FAILURE` on encode. HTTP 400 returned.
- **Remaining Risk**: Low.

### Abuse Case 3: Path Traversal
- **Attacker Goal**: Overwrite sensitive server files.
- **Attack Path**: Uploads an image with the filename `../../../etc/passwd`.
- **Potential Impact**: Critical system compromise.
- **Existing Defense**: StegoVault ignores the filename entirely and processes the upload strictly in volatile memory.
- **Detection**: None necessary (attack fails silently on the upload parser).
- **Remaining Risk**: None.

### Abuse Case 4: Cross-User History Access (IDOR)
- **Attacker Goal**: Read another user's operational history.
- **Attack Path**: Modifies API requests to `/api/audit/` to fetch logs.
- **Potential Impact**: Information disclosure.
- **Existing Defense**: The backend derives the target `user_id` strictly from the JWT session cookie, preventing parameter tampering.
- **Detection**: N/A.
- **Remaining Risk**: None.

---

## 5. Threat / Risk Register

| ID | Threat | Asset | Attack Vector | STRIDE | Impact | Likelihood | Existing Mitigation | Residual Risk | Status |
|:---|:---|:---|:---|:---|:---|:---|:---|:---|:---|
| TR-01 | Password Brute Force | User Accounts | Login Endpoint | S | High | Med | `slowapi` rate limits, Argon2id | Low | IMPLEMENTED |
| TR-02 | Session Hijacking | JWT Cookies | XSS / Network | S, E | High | Low | `HttpOnly`, `SameSite=Lax`, HTTPS | Low | IMPLEMENTED |
| TR-03 | Decompression Bomb | Server Memory | Image Upload | D | High | Med | Pillow pixel limits, 15MB file cap | Low | IMPLEMENTED |
| TR-04 | Path Traversal | Filesystem | Filename Param | T, E | Critical| Low | In-memory processing (`io.BytesIO`) | None | IMPLEMENTED |
| TR-05 | Payload Tampering | Secret Data | Intercepted PNG | T | Med | Med | AES-256-GCM authentication tags | None | IMPLEMENTED |
| TR-06 | Sensitive Data Logging | Audit Logs | Unhandled Errors| I | High | Low | Generic error mappers, scrubbed logs | Low | IMPLEMENTED |
| TR-07 | Statistical Detection | Secret Data | Steganalysis | I | Med | High | None (LSB inherent limitation) | Med | REQUIRES VERIFICATION (User training) |
| TR-08 | Cross-User Access | Audit Logs | API Tampering | I, E | High | Low | Strict JWT `user_id` scoping | None | IMPLEMENTED |
