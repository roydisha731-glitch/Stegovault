# StegoVault REST API Documentation

The StegoVault REST API is served under the `/api` prefix. Interactive OpenAPI documentation is available at `/docs` and `/redoc` in development (disabled by default in production via `ENABLE_API_DOCS=false`).

## 1. Endpoints Overview

| Method | Endpoint | Protection | Rate Limit (Default) | Summary | Content-Type |
| :--- | :--- | :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | **Public** | — | Service health & operational status | `application/json` |
| `POST` | `/api/auth/register` | **Public** | `5/minute` | Register user with Argon2id hash | `application/json` |
| `POST` | `/api/auth/login` | **Public** | `5/minute` | Authenticate credentials & issue HttpOnly cookie | `application/json` |
| `POST` | `/api/auth/logout` | **Public** | — | Clear HttpOnly session cookie (works even if expired) | `application/json` |
| `GET` | `/api/auth/me` | **Protected** | — | Retrieve active user profile | `application/json` |
| `POST` | `/api/stego/encode` | **Protected** | `10/minute` | Encrypt (Scrypt v2 + AES-256-GCM) & embed LSB | `multipart/form-data` -> `image/png` |
| `POST` | `/api/stego/decode` | **Protected** | `10/minute` | Extract LSB & decrypt payload (v2 and legacy v1) | `multipart/form-data` -> `application/json` |
| `POST` | `/api/stego/analyze` | **Protected** | `20/minute` | Carrier capacity, steganalysis metrics & optional MSE/PSNR | `multipart/form-data` -> `application/json` |
| `GET` | `/api/audit/` | **Protected** | — | Fetch paginated operational history for current user | `application/json` |
| `GET` | `/api/audit/summary` | **Protected** | — | Fetch operational history summary counts | `application/json` |

> **CSRF Protection:** Cookie-authenticated `POST`/`PUT`/`PATCH`/`DELETE` requests with an untrusted `Origin` or `Referer` header receive `HTTP 403 Forbidden`. Requests using `Authorization: Bearer <token>` are unaffected.

---

## 2. Authentication API Endpoints

### 2.1 User Registration
**`POST /api/auth/register`** *(5/minute)*

Registers a new account with Argon2id password hashing and sets an `HttpOnly` session cookie (`stegovault_session`).

- **Password rules:** 8–128 characters, at least one letter, and at least one digit or special character.
- **Duplicate email:** Returns `HTTP 409 Conflict`.

**Request Body (`application/json`):**
```json
{
  "email": "user@example.com",
  "password": "StrongPassword123!"
}
```

### 2.2 User Login
**`POST /api/auth/login`** *(5/minute)*

Authenticates credentials with constant-time dummy Argon2id verification on nonexistent/inactive emails. Returns generic `HTTP 401 Unauthorized` (`{"detail": "Invalid email or password."}`) on failure.

### 2.3 Logout & Current Profile
- **`POST /api/auth/logout`**: Deletes `stegovault_session` cookie cleanly even if the token is expired/invalid, and logs a `LOGOUT` audit entry when a valid user session is present.
- **`GET /api/auth/me`**: Returns `{ id, email, role, is_active, created_at }` (never returns `password_hash`).

---

## 3. Protected Steganography Endpoints

### 3.1 Encode (Encrypt & Embed)
**`POST /api/stego/encode`** *(Requires Authentication, 10/minute)*

**Request Form Parameters (`multipart/form-data`):**
- `image` *(File, Required)*: Valid lossless PNG or BMP cover image (max 15 MB, max 4096×4096 px, max 25 MP, magic-byte verified).
- `message` *(string, Required)*: Non-empty UTF-8 plaintext message (max 5 MB).
- `password` *(string, Required)*: Encryption passphrase — **minimum 12 characters** (`MIN_ENCODE_PASSPHRASE_LENGTH=12`).

**Success Response (`200 OK`):**
- **Content-Type:** `image/png`
- **Headers:** `Content-Disposition: attachment; filename=stego.png`, `Cache-Control: no-store`
- **Body:** Binary PNG carrier containing the `STEGOV01` header and AES-256-GCM / Scrypt v2 (`N=2^17`) ciphertext.

**Error Responses:**
- `400 Bad Request`: Passphrase `< 12` chars, empty message, unsupported/corrupted image, dimensions exceeded, or payload larger than carrier capacity.
- `401 Unauthorized`: Missing or invalid session.
- `413 Content Too Large`: Upload exceeds `MAX_FILE_SIZE_BYTES` (15 MB).
- `429 Too Many Requests`: Rate limit exceeded.
- `503 Service Unavailable`: Cryptographic concurrency queue busy (`Retry-After: 5`).

### 3.2 Decode (Extract & Decrypt)
**`POST /api/stego/decode`** *(Requires Authentication, 10/minute)*

Supports both **v2 (`N=2^17`)** and **legacy v1 (`N=2^14`)** encrypted payloads, and accepts any non-empty passphrase for backward compatibility with previously encoded images.

**Request Form Parameters (`multipart/form-data`):**
- `image` *(File, Required)*: Stego PNG or BMP image.
- `password` *(string, Required)*: Non-empty decryption passphrase.

**Success Response (`200 OK`):**
```json
{
  "success": true,
  "message": "Original secret text message"
}
```

**Error Responses:** `400` (wrong password, tampered image, missing StegoVault payload, malformed header), `401`, `413`, `429`, `503`.

### 3.3 Analyze Image
**`POST /api/stego/analyze`** *(Requires Authentication, 20/minute)*

**Request Form Parameters (`multipart/form-data`):**
- `image` *(File, Required)*: PNG or BMP image to inspect.
- `original_image` *(File, Optional)*: Original cover image of identical dimensions for MSE/PSNR fidelity comparison.

**Success Response (`200 OK`):**
```json
{
  "width": 800,
  "height": 600,
  "mode": "RGB",
  "format": "PNG",
  "file_size": 245120,
  "capacity_bytes": 179988,
  "has_stego_payload": true,
  "advanced": {
    "entropy": 7.95,
    "chi_square": 150.2,
    "chi_square_interpretation": "Some statistical characteristics differ from expected natural distributions.",
    "suspicion_indicator": "MODERATE INDICATION",
    "lsb": {
      "zeros": 720000,
      "ones": 720000,
      "zero_percentage": 50.0,
      "one_percentage": 50.0
    },
    "histogram": {
      "r": [100, 100, 150],
      "g": [200, 100, 50],
      "b": [0, 0, 0]
    }
  },
  "comparison": {
    "mse": 0.022187,
    "psnr": 64.67,
    "psnr_display": "64.67 dB",
    "identical": false,
    "interpretation": "Imperceptible difference (PSNR >= 60 dB). Visual distortion is practically zero."
  }
}
```

---

## 4. Protected Audit & History Endpoints

### 4.1 Get Audit History
**`GET /api/audit/`** *(Requires Authentication)*

Retrieves paginated audit logs scoped strictly to `current_user.id`, ordered newest first.

**Query Parameters:**
- `skip` *(int, Optional, `>= 0`)*: Pagination offset. Default: `0`.
- `limit` *(int, Optional, `1..100`)*: Page size. Default: `20`.

**Success Response (`200 OK`):**
```json
{
  "items": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "user_id": "123e4567-e89b-12d3-a456-426614174000",
      "action": "ENCODE",
      "status": "SUCCESS",
      "timestamp": "2026-12-30T13:00:00Z",
      "ip_address": "127.0.0.1",
      "user_agent": "Mozilla/5.0 ...",
      "details": {
        "image_width": 800,
        "image_height": 600,
        "payload_size_bytes": 96
      }
    }
  ],
  "total": 1,
  "page": 1,
  "page_size": 20,
  "pages": 1
}
```

### 4.2 Get Audit Summary
**`GET /api/audit/summary`** *(Requires Authentication)*

Returns `{ total_operations, successful_operations, failed_operations, images_encoded, images_decoded, images_analyzed }`.
