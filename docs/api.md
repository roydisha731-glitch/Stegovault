# StegoVault REST API Documentation

The StegoVault REST API is served over HTTP with base prefix `/api`. Interactive documentation is available via Swagger UI at `/docs` and ReDoc at `/redoc`.

## 1. Endpoints Overview

| Method | Endpoint | Protection | Summary | Content-Type |
|---|---|---|---|---|
| `GET` | `/api/health` | **Public** | Service health & operational uptime | `application/json` |
| `POST` | `/api/auth/register` | **Public** | Register user with Argon2id hash | `application/json` $\to$ `application/json` |
| `POST` | `/api/auth/login` | **Public** | Authenticate credentials & issue session | `application/json` $\to$ `application/json` |
| `POST` | `/api/auth/logout` | **Public** | Invalidate HttpOnly session cookie | `application/json` $\to$ `application/json` |
| `GET` | `/api/auth/me` | **Protected** | Retrieve active user profile | `application/json` |
| `POST` | `/api/stego/encode` | **Protected** | Encrypt & embed secret payload | `multipart/form-data` $\to$ `image/png` |
| `POST` | `/api/stego/decode` | **Protected** | Extract & decrypt secret payload | `multipart/form-data` $\to$ `application/json` |
| `POST` | `/api/stego/analyze` | **Protected** | Carrier diagnostics, MSE/PSNR & Steganalysis | `multipart/form-data` $\to$ `application/json` |
| `GET` | `/api/audit/` | **Protected** | Fetch paginated operational history | `application/json` |
| `GET` | `/api/audit/summary` | **Protected** | Fetch operational history statistics | `application/json` |

## 2. Authentication API Endpoints

### 2.1 User Registration
**`POST /api/auth/register`**

Registers a new user account using Argon2id password hashing and sets an HttpOnly session cookie. Rate-limited to 5/minute.

**Request Body (`application/json`):**
```json
{
  "email": "user@example.com",
  "password": "StrongPassword123!"
}
```

### 2.2 User Login
**`POST /api/auth/login`**

Authenticates credentials. Returns generic `HTTP 401` on invalid credentials to prevent account enumeration. Rate-limited to 5/minute.

**Request Body (`application/json`):**
```json
{
  "email": "user@example.com",
  "password": "StrongPassword123!"
}
```

## 3. Protected Steganography Endpoints

### 3.1 Encode (Encrypt & Embed)
**`POST /api/stego/encode`** *(Requires Authentication, 10 req/min)*

**Request Form Parameters (`multipart/form-data`):**
- `image` *(File, Required)*: Valid PNG cover image (Max 15MB, 25 Megapixels).
- `message` *(string, Required)*: Plaintext message to hide.
- `password` *(string, Required)*: Passphrase used for Scrypt key derivation.

**Success Response (200 OK):**
- **Content-Type**: `image/png`
- **Body**: Binary PNG image containing the encrypted payload.

### 3.2 Decode (Extract & Decrypt)
**`POST /api/stego/decode`** *(Requires Authentication, 10 req/min)*

**Request Form Parameters (`multipart/form-data`):**
- `image` *(File, Required)*: Encrypted stego PNG image.
- `password` *(string, Required)*: Passphrase used for AES-256-GCM decryption.

**Success Response (200 OK):**
```json
{
  "success": true,
  "message": "Original secret text message"
}
```

### 3.3 Analyze Image
**`POST /api/stego/analyze`** *(Requires Authentication, 20 req/min)*

**Request Form Parameters (`multipart/form-data`):**
- `image` *(File, Required)*: Image to inspect.
- `original_image` *(File, Optional)*: Cover image for MSE/PSNR fidelity computation.

**Success Response (200 OK):**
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
    "chi_square_interpretation": "Some statistical characteristics differ...",
    "suspicion_indicator": "MODERATE INDICATION",
    "lsb": {
      "zeros": 240000,
      "ones": 240000,
      "zero_percentage": 50.0,
      "one_percentage": 50.0
    },
    "histogram": {
      "r": [100, 100, 150, ...],
      "g": [200, 100, 50, ...],
      "b": [0, 0, 0, ...]
    }
  },
  "comparison": {
    "mse": 0.333333,
    "psnr": 52.9,
    "psnr_display": "52.9 dB",
    "identical": false,
    "interpretation": "Excellent visual fidelity (PSNR >= 45 dB)."
  }
}
```

## 4. Protected Audit & History Endpoints

### 4.1 Get Audit History
**`GET /api/audit/`** *(Requires Authentication)*

Retrieves a paginated list of operational logs scoped to the authenticated user. Passwords and secret plaintexts are excluded from the database structure.

**Query Parameters:**
- `skip` *(int, Optional)*: Offset for pagination. Default: 0.
- `limit` *(int, Optional)*: Maximum records to return. Default: 50.

**Success Response (200 OK):**
```json
{
  "items": [
    {
      "id": 101,
      "action": "ENCODE",
      "status": "SUCCESS",
      "timestamp": "2026-10-03T20:15:00Z",
      "metadata": { "image_width": 800, "image_height": 600 }
    }
  ],
  "total": 1
}
```
