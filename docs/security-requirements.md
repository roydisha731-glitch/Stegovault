# StegoVault Security Requirements

This document translates the identified threats into concrete security requirements that the StegoVault development team must maintain to ensure ongoing application security.

## 1. Authentication & Session Management
- **SR-AUTH-01**: Protected API endpoints MUST reject any request lacking a valid, unexpired session token.
- **SR-AUTH-02**: Passwords MUST NEVER be stored in plaintext. Passwords MUST be hashed using Argon2id with unique, random salts.
- **SR-AUTH-03**: Authentication tokens (JWTs) MUST be delivered exclusively via secure cookies configured with `HttpOnly` and `SameSite=Lax`. Tokens MUST NOT be exposed to the client-side JavaScript environment (e.g., LocalStorage).
- **SR-AUTH-04**: Authentication errors MUST return generic responses (e.g., "Invalid credentials") to prevent user enumeration.

## 2. Authorization & Data Segregation
- **SR-AUTHZ-01**: Every database query fetching user-specific data (e.g., Audit Logs) MUST be explicitly scoped to the authenticated user's ID.
- **SR-AUTHZ-02**: Users MUST NOT be able to access, modify, or delete another user's historical operations or data.

## 3. Cryptography
- **SR-CRYPT-01**: The application MUST NOT implement custom cryptographic algorithms. Industry-standard, authenticated encryption (AES-256-GCM) MUST be used.
- **SR-CRYPT-02**: Every encryption operation MUST generate a new, cryptographically secure random salt (16 bytes) and nonce (12 bytes).
- **SR-CRYPT-03**: Ciphertext tampering MUST be detected via authentication tag verification, resulting in a generic decryption failure without returning partial plaintexts.
- **SR-CRYPT-04**: Keys MUST be derived dynamically from the user's password using a memory-hard Key Derivation Function (Scrypt).

## 4. Input Validation & File Handling
- **SR-FILE-01**: Uploaded images MUST be validated by inspecting their binary magic bytes, not by trusting the client-provided file extension or MIME type.
- **SR-FILE-02**: The application MUST enforce a hard cap on file sizes (15MB) and total image dimensions (25 Megapixels) to prevent decompression bombs and memory exhaustion.
- **SR-FILE-03**: The application MUST NOT concatenate user-provided filenames into filesystem paths. 
- **SR-FILE-04**: Temporary files MUST NOT be used. All image processing MUST occur in volatile memory (`io.BytesIO`).

## 5. Operational Security & Logging
- **SR-OPS-01**: Passwords, plaintext secret messages, encryption keys, and image byte arrays MUST NOT be written to application or audit logs.
- **SR-OPS-02**: The application MUST handle unhandled exceptions gracefully, returning generic errors to the client without exposing internal stack traces, SQL queries, or filesystem paths.
- **SR-OPS-03**: API endpoints MUST enforce rate limits (e.g., 5-20 requests/minute) to prevent brute-force and Denial of Service (DoS) attacks.
- **SR-OPS-04**: HTTP responses MUST include baseline security headers, including `X-Content-Type-Options`, `X-Frame-Options`, and `Referrer-Policy`.
- **SR-OPS-05**: Cross-Origin Resource Sharing (CORS) MUST NOT use the `*` wildcard when credentials are required. Permitted origins must be strictly configured via environment variables.
