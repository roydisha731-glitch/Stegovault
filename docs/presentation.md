# StegoVault: Presentation & Viva Preparation Guide

**Project Title**: StegoVault — Secure Image Steganography and Steganalysis Web Application  
**Domain**: Cybersecurity, Applied Cryptography & Information Hiding  

---

## 1. Problem Statement
In open digital communication environments, transmitting encrypted files often flags automated network inspection systems, deep packet inspection (DPI), and surveillance filters. Cryptography protects data secrecy but fails to hide the fact that communication is occurring. Conversely, standard steganography tools embed raw, unencrypted text directly into pixels, leaving data vulnerable if an analyst extracts bitplanes.

## 2. Proposed Solution
**StegoVault** resolves this vulnerability through a **Defense-in-Depth hybrid model**:
1. It mandates **AES-256-GCM authenticated encryption** with **Scrypt key derivation** before embedding.
2. It embeds the resulting ciphertext into the **Least Significant Bits (LSB)** of lossless PNG/BMP carriers.
3. It integrates an **image fidelity analytics engine (MSE & PSNR)** to evaluate cover degradation.

## 3. Core Objectives
- Conceal arbitrary UTF-8 text messages within lossless digital images with zero visual degradation.
- Provide end-to-end cryptographic confidentiality and cryptographic tamper detection.
- Reject oversized payloads and decompression bomb attacks.
- Operate entirely in volatile memory with zero cloud and disk persistence.
- Provide a responsive, cybersecurity-oriented web interface for analysis, encoding, and decoding.

## 4. System Architecture & Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS v4, Lucide Icons.
- **Backend**: Python 3.14, FastAPI, Uvicorn (ASGI).
- **Processing**: Pillow (PIL) for in-memory C-level image manipulation.
- **Cryptography**: Python `cryptography` library (AES-256-GCM, Scrypt KDF).
- **Architecture**: Decoupled Client-Server REST model via HTTP multipart streaming.

---

## 5. Algorithmic Breakdown

### 5.1 Least Significant Bit (LSB) Steganography
- Modifies the 8th bit of each RGB color channel.
- Each pixel provides 3 embeddable bits.
- Relative pixel luminance change is $\le 1/255 \approx 0.39\%$, completely invisible to human vision.
- In RGBA images, the **Alpha channel is preserved untouched** to prevent transparency distortion.

### 5.2 Key Derivation Function (Scrypt)
- **Parameters**: $N=16384$ (CPU/RAM cost), $r=8$ (block size), $p=1$ (parallelization), 32-byte key.
- Uses a cryptographically secure 16-byte random salt (`os.urandom(16)`).
- Protects passphrases against high-speed GPU and ASIC dictionary attacks.

### 5.3 Symmetric Cipher: AES-256-GCM
- Authenticated Encryption with Associated Data (AEAD).
- Uses a unique 12-byte random nonce per encryption (`os.urandom(12)`).
- 16-byte GMAC authentication tag verifies both confidentiality and integrity.
- Any pixel tampering causes immediate decryption failure (`StegoDecryptionError`).

---

## 6. End-to-End Workflow

### 6.1 Encode Pipeline
1. Client uploads PNG cover image, secret message, and passphrase.
2. Server validates format, binary magic bytes, file size ($\le 15\text{ MB}$), and dimensions ($\le 4096\text{ px}$).
3. Server checks capacity: $\max(0, \lfloor(W \times H \times 3)/8\rfloor - 12)$.
4. Password + Salt $\to$ Scrypt KDF $\to$ 256-bit AES key.
5. Plaintext $\to$ AES-256-GCM $\to$ Ciphertext + Tag.
6. Container assembled: `b"STEGOV01"` + `Length (4B)` + `Ciphertext`.
7. Container embedded sequentially into RGB LSBs.
8. Server returns generated stego PNG stream.

### 6.2 Decode Pipeline
1. Client uploads stego PNG image and passphrase.
2. Server verifies `b"STEGOV01"` magic header and checks length bounds.
3. Server extracts exactly $L$ bytes of payload.
4. Extracted Salt + Password $\to$ Scrypt KDF $\to$ 256-bit AES key.
5. AES-256-GCM verifies 16-byte tag and decrypts ciphertext.
6. Plaintext returned in JSON response.

---

## 7. Image Analysis & Steganalysis Diagnostics
- **Mean Squared Error (MSE)**: Average squared pixel delta across color channels. Typical StegoVault values: $\text{MSE} < 0.01$.
- **Peak Signal-to-Noise Ratio (PSNR)**: Logarithmic measure of fidelity in decibels:
  $$\text{PSNR} = 10 \cdot \log_{10}\left(\frac{255^2}{\text{MSE}}\right)$$
  Typical StegoVault output: $\text{PSNR} > 70\text{ dB}$, confirming near-perfect visual imperceptibility.

---

## 8. Security Controls & Privacy
- **Zero Disk Persistence**: All image buffers are processed in volatile RAM (`io.BytesIO`).
- **Decompression Bomb Protection**: Pillow pixel limit set to 25 Megapixels.
- **Anti-Extension Spoofing**: Validates real binary magic bytes (`\x89PNG\r\n\x1a\n` and `BM`).
- **No Password/Secret Logging**: Logger scrubs all sensitive data.
- **Sanitized Errors**: No Python tracebacks or internal file paths returned to clients.

---

## 9. Limitations & Future Scope
### Current Limitations:
- Spatial LSB embedding is destroyed by lossy compression (JPEG, WhatsApp, social media compression).
- Payload capacity is bounded by image dimensions ($\approx 37\text{ KB}$ per $1000\times 1000$ image).

### Future Enhancements:
- Frequency-domain steganography (Discrete Cosine Transform / DCT) for JPEG robustness.
- Spread-spectrum steganography using pseudo-random pixel intervals.
- Automated Sample Pair Analysis (SPA) and Chi-Square steganalysis curves.

---

## 10. High-Probability Viva Questions & Model Answers

### Q1: What is the core difference between Steganography and Cryptography?
**Answer**: Cryptography scrambles data so that unauthorized third parties cannot read it, but the presence of the encrypted file is visible. Steganography conceals the very existence of the communication by embedding it inside an innocent carrier medium like an image.

### Q2: Why does StegoVault encrypt the message before embedding it?
**Answer**: Defense-in-depth. If an attacker discovers that an image carries hidden data or extracts the LSB bitplane, an unencrypted payload is instantly compromised. With AES-256-GCM encryption, the attacker extracts only high-entropy pseudorandom ciphertext that cannot be decrypted without the secret passphrase.

### Q3: Why is AES-GCM preferred over AES-CBC or AES-ECB?
**Answer**: AES-ECB leaks structural patterns and does not use an IV. AES-CBC requires separate HMAC hashing for integrity. AES-GCM is an Authenticated Encryption with Associated Data (AEAD) mode that guarantees confidentiality and integrity in a single pass with constant-time tag verification.

### Q4: Why is Scrypt used instead of standard SHA-256 for key derivation?
**Answer**: SHA-256 is designed to be extremely fast, making it susceptible to brute-force dictionary attacks using GPUs and ASICs. Scrypt is a memory-hard KDF requiring significant RAM ($N=16384, r=8$), drastically increasing the cost and time of offline password cracking.

### Q5: Why are PNG and BMP supported, but not JPEG?
**Answer**: PNG and BMP use lossless compression (DEFLATE / raw rasters), which preserves pixel values exactly. JPEG uses lossy discrete cosine transform (DCT) quantization, which discards high-frequency pixel variations, completely destroying LSB modifications upon saving.

### Q6: What does a PSNR value of 70 dB tell us?
**Answer**: A PSNR of 70 dB indicates that the Mean Squared Error between the original image and stego image is extremely small ($\approx 0.003$), meaning the modification is completely imperceptible to the human eye. However, it does not guarantee immunity against statistical steganalysis tests like Sample Pair Analysis.

### Q7: How does StegoVault prevent decompression bomb attacks?
**Answer**: By configuring `Image.MAX_IMAGE_PIXELS = 25,000,000` and bounding dimensions to $4096\times 4096\text{ px}$. If a malicious small file attempts to decompress into excessive RAM, Pillow raises `DecompressionBombError`, which StegoVault intercepts and rejects with HTTP 400.

### Q8: How does StegoVault handle transparency in PNG images?
**Answer**: In RGBA PNG images, StegoVault modifies only the Red, Green, and Blue channels. The Alpha channel is skipped to ensure that transparent backgrounds and anti-aliasing edges remain undisturbed.
