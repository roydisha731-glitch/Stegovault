# StegoVault 🛡️

**StegoVault** is an academic cybersecurity research platform combining **Advanced Steganography** and **Authenticated Cryptography**. It provides a secure, web-based interface for hiding secret messages inside PNG images using Least Significant Bit (LSB) insertion, safeguarded by AES-256-GCM encryption and Argon2id authentication.

## 🎯 Problem Statement
Transmitting sensitive information often draws suspicion. While encryption obscures the *meaning* of a message, it fails to hide the *existence* of the communication. StegoVault solves this by cryptographically scrambling the payload and burying it imperceptibly within the microscopic color variations of an image carrier.

## ✨ Key Features
- **Zero-Persistence Processing**: Operations are performed entirely in volatile memory (`io.BytesIO`). Passwords, raw payloads, and uploaded images are never written to disk.
- **Authenticated Cryptography**: Secret messages are encrypted via AES-256-GCM, preventing tampering via constant-time authentication tag verification.
- **Memory-Hard Key Derivation**: Keys are generated using Scrypt ($N=16384$, $r=8$, $p=1$) with cryptographically secure salts.
- **Advanced Steganalysis Metrics**: Interactive analysis dashboard featuring Shannon Entropy, Chi-Square ($X^2$) distribution testing, LSB zero/one ratios, and fidelity measurement (MSE / PSNR).
- **Secure Authentication**: Argon2id password hashing with JSON Web Tokens (JWT) secured via strict `HttpOnly` and `SameSite=Lax` cookies to mitigate XSS and CSRF.
- **API Abuse Protection**: Endpoint throttling via `slowapi` to mitigate brute-force and resource-exhaustion attacks.

## 🏛️ Architecture & Pipeline
StegoVault follows a decoupled client-server architecture:
- **Frontend**: React + Vite SPA using Tailwind CSS and Lucide React.
- **Backend**: FastAPI providing robust REST endpoints.
- **Database**: SQLite (local) / PostgreSQL (production) via SQLAlchemy ORM.

### Steganographic Workflow
1. **Upload & Validate**: The carrier image undergoes Magic Byte verification, dimensions checking, and size bounding.
2. **KDF & Encryption**: Scrypt derives a 256-bit key from the user's password. The message is encrypted using AES-GCM with a random Nonce and Salt.
3. **LSB Embedding**: The binary ciphertext, along with a `STEGOV01` magic header and integrity metadata, replaces the 0th bitplane of the image's RGB channels.
4. **Volatile Export**: The resulting stego-image is streamed directly back to the client.

## 🔒 Security & Threat Modeling
StegoVault's architecture is fortified against standard web vulnerabilities:
- **IDOR / Cross-User Access**: Audit logs strictly enforce `user_id == current_user.id` SQL filters.
- **Path Traversal**: Filenames are explicitly ignored. Images are processed directly from memory buffers.
- **Decompression Bombs**: Pillow limits enforce a maximum footprint of 25 Megapixels.
- **Error Leakage**: Generic error mappers intercept stack traces and filesystem paths.

For full details, read the [Threat Model](docs/threat-model.md) and [Security Architecture](docs/security-architecture.md).

## 🚀 Installation & Setup

### Prerequisites
- Node.js (v18+)
- Python (3.10+)

### 1. Environment Configuration
Create `.env` inside the `backend/` directory:
```ini
ENVIRONMENT=development
DATABASE_URL=sqlite:///./stegovault.db
AUTH_SECRET_KEY=generate_a_secure_random_string_here
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

### 2. Backend Setup
```bash
cd backend
python -m venv venv
# Windows: venv\Scripts\activate | Unix: source venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
python -m uvicorn app.main:app --reload
```

### 3. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```

## 🧪 Testing
The backend features a comprehensive Pytest suite (70+ tests) verifying cryptography, steganography, security controls, and endpoint isolation.
```bash
cd backend
python -m pytest
```

## 📚 Documentation
- [Threat Model](docs/threat-model.md)
- [Security Architecture](docs/security-architecture.md)
- [Security Requirements](docs/security-requirements.md)
- [Advanced Steganalysis](docs/steganalysis.md)
- [REST API Reference](docs/api.md)

## ⚠️ Known Limitations
- Standard LSB steganography is inherently vulnerable to advanced statistical detection (such as Chi-Square testing) if the payload capacity utilization is high. StegoVault provides the **Analysis Dashboard** specifically to highlight these anomalies. 
- Transformations (compression, resizing, social media uploads) will destructively erase the steganographic payload.

## 🔮 Future Improvements
- Multi-Factor Authentication (MFA).
- Advanced steganography algorithms (Matrix Embedding, DCT-based JPEG steganography) to evade statistical detection.
- Distributed Redis caching for horizontal rate limiting.