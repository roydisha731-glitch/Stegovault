# StegoVault Security Architecture

## 1. System Overview
StegoVault is a secure web application that hides encrypted secret messages within image files using Least Significant Bit (LSB) steganography. It provides an end-to-end secure workflow, combining robust cryptographic primitives (AES-256-GCM) with volatile in-memory image processing to prevent persistence of sensitive data.

## 2. Components
- **Frontend**: React SPA (Single Page Application) built with Vite, styled with Tailwind CSS. It handles user interactions, form validations, and securely communicates with the backend via API endpoints.
- **Backend/API**: FastAPI-based REST API providing endpoints for authentication, steganography operations (encode/decode/analyze), and audit history.
- **Steganography Engine**: Python-based LSB processor utilizing `Pillow` for image manipulation and bitwise embedding/extraction.
- **Cryptographic Engine**: Implements `cryptography.hazmat` for AES-256-GCM encryption/decryption and Scrypt key derivation.
- **Database**: SQLite (local) or PostgreSQL (production) for storing user credentials (hashed) and audit logs.
- **Audit Logger**: A middleware-style service tracking operational success/failure metadata without recording sensitive context.
- **Rate Limiter**: `slowapi`-based token bucket preventing brute-force and resource-exhaustion attacks.

## 3. Data Flow Diagrams

### High-Level System Architecture
```mermaid
flowchart TD
    User((User)) -->|HTTPS / UI Interactions| React[React Frontend]
    React -->|REST API + HttpOnly Cookies| FastAPI[FastAPI Backend]
    
    subgraph Backend Security Context
        FastAPI --> Auth[Auth Middleware]
        FastAPI --> RateLimit[Rate Limiter]
        Auth --> StegoRouter[Steganography Router]
        Auth --> AuditRouter[Audit Router]
    end

    StegoRouter --> Validation[Input & File Validation]
    Validation --> Crypto[AES-256-GCM Crypto Engine]
    Crypto --> LSB[LSB Image Processor]
    
    LSB -.->|Volatile Memory| BytesIO[(RAM: io.BytesIO)]
    
    StegoRouter --> AuditService[Audit Service]
    AuditRouter --> DB[(Relational DB)]
    AuditService --> DB
```

### Stego Encode Data Flow
```mermaid
flowchart LR
    Upload[Upload PNG + Message + Password] --> Validate[Validate Image Size/Type]
    Validate --> KDF[Scrypt Key Derivation]
    KDF --> Encrypt[AES-256-GCM Encrypt]
    Encrypt --> Embed[LSB Bitwise Embedding]
    Embed --> Export[Generate PNG Stream]
    Export --> Response[Return Stego Image]
```

## 4. Trust Boundaries
1. **Browser ↔ API (Internet Boundary)**
   - *Crosses*: HTTP requests, file uploads, JWT session cookies, passwords.
   - *Untrusted because*: The client environment is entirely controlled by the user/attacker.
   - *Controls*: TLS (HTTPS/HSTS), CORS restrictions, CSRF protection via SameSite cookies, input validation, and rate limiting.
2. **API ↔ Image Processor (File Boundary)**
   - *Crosses*: Binary file streams.
   - *Untrusted because*: Uploaded files can contain malware, malformed headers, or decompression bombs.
   - *Controls*: Magic bytes validation, 15MB file size limit, 25 Megapixel Pillow decompression bomb limit.
3. **API ↔ Database (Data Boundary)**
   - *Crosses*: SQL queries.
   - *Untrusted because*: Inputs could contain SQL injection vectors.
   - *Controls*: SQLAlchemy ORM utilizing strict parameterized queries.

## 5. Authentication Architecture
- **Password Storage**: Argon2id (OWASP recommended) with unique salts, memory-hard hashing, and multiple iterations.
- **Session Management**: JWT (JSON Web Tokens) signed with HS256. Delivered exclusively via `HttpOnly` and `SameSite=Lax` secure cookies to mitigate XSS interception and CSRF attacks. LocalStorage is strictly avoided for token storage.

## 6. Authorization Architecture
- **User Scoping**: Every database query requesting user-specific data (e.g., operation history, audit logs) enforces an explicit filter: `user_id == current_user.id`. 
- **Endpoint Protection**: The `Depends(get_current_active_user)` FastAPI dependency strictly blocks unauthenticated requests from reaching protected endpoints.

## 7. Cryptographic Architecture
- **Key Derivation**: `Scrypt` ($N=16384$, $r=8$, $p=1$) derives a 256-bit key from the user's password and a randomly generated 16-byte salt.
- **Encryption**: `AES-256-GCM` provides Authenticated Encryption with Associated Data (AEAD). It ensures both confidentiality and integrity.
- **Nonce/Salt**: A fresh 12-byte nonce and 16-byte salt are securely generated using `os.urandom()` for every encode operation.
- **Integrity**: GCM produces a 16-byte authentication tag. Any tampering with the ciphertext, salt, or nonce results in a constant-time validation failure during decryption.

## 8. File-Processing Security (Zero Persistence)
- **Volatile Processing**: Uploaded images are streamed directly into `io.BytesIO`. Files are *never* written to the backend filesystem.
- **Path Traversal Mitigation**: Client-provided filenames (`image.filename`) are ignored for file creation or routing, nullifying `../../../` attacks.

## 9. API Security
- **Security Headers**: API responses include `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Strict-Transport-Security` (in production).
- **Error Handling**: Exceptions are caught globally. Stack traces, file paths, and database schema errors are mapped to generic, safe error strings (e.g., "Internal Server Error" or "Decryption Failed").

## 10. Audit Logging
- **Safe Metadata**: The `AuditService` strictly logs operational metadata (timestamp, user, IP, action, status).
- **Data Scrubbing**: Secrets (passwords, plaintexts, image bytes) are explicitly omitted from the audit tracking pipeline.

## 11. Rate Limiting
- **Implementation**: `slowapi` provides IP-based token-bucket rate limiting.
- **Protections**: Protects authentication endpoints against brute force (5 req/min) and image processing against resource exhaustion (10-20 req/min).

## 12. Security Assumptions
- TLS (HTTPS) is successfully deployed in production.
- The hosting environment/OS memory is secured against arbitrary memory reading.
- The `AUTH_SECRET_KEY` is securely injected via environment variables and is sufficiently long.

## 13. Security Limitations
- **Steganalysis**: Standard LSB is susceptible to statistical detection (e.g., Chi-Square analysis) if the carrier image is highly saturated with payload. It provides concealment, not mathematical invisibility.
- **Denial of Service**: While rate limiting prevents trivial DoS, sophisticated distributed attacks (DDoS) require upstream infrastructure protection (e.g., Cloudflare, AWS WAF).

## 14. Future Security Improvements
- Integration of a robust CSP (Content Security Policy) strictly aligned with production frontend compilation.
- Out-of-band MFA (Multi-Factor Authentication) for account login.
- Advanced steganography algorithms (e.g., matrix embedding) to resist statistical steganalysis.
