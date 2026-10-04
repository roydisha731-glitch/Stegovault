# StegoVault Steganography & Fidelity Theory

This document details the mathematical models, bit-plane manipulation techniques, capacity limits, and image fidelity analytics utilized in the StegoVault steganography engine.

---

## 1. Least Significant Bit (LSB) Steganography

### 1.1 Digital Color Representation
A standard true-color 24-bit digital image represents each pixel through three 8-bit color channels:
$$\text{Pixel} = (R, G, B) \quad \text{where } R, G, B \in [0, 255]$$

Each color channel is stored as an 8-bit binary byte ($b_7 b_6 b_5 b_4 b_3 b_2 b_1 b_0$), where $b_7$ is the **Most Significant Bit (MSB)** with weight $2^7 = 128$, and $b_0$ is the **Least Significant Bit (LSB)** with weight $2^0 = 1$.

```text
Bit Position:  b7   b6   b5   b4   b3   b2   b1   b0 (LSB)
Binary Weight: 128  64   32   16   8    4    2    1
```

### 1.2 Bit Substitution Mechanics
When modifying the LSB ($b_0$), the pixel channel value can change by at most $\pm 1$:
$$\text{Relative Luminance Delta} = \frac{1}{255} \approx 0.392\%$$
This minor variation falls well below the human visual threshold, rendering the visual appearance of the modified image identical to the naked eye.

#### Embedding Operation:
To embed message bit $s \in \{0, 1\}$ into channel value $C$:
$$C_{\text{stego}} = (C \ \& \ \text{0xFE}) \ | \ s$$

#### Extraction Operation:
To extract embedded bit $s$ from stego channel $C_{\text{stego}}$:
$$s = C_{\text{stego}} \ \& \ 1$$

---

## 2. Channel Architecture & Alpha Channel Preservation

### 2.1 RGB Images (3 bits per pixel)
For standard 24-bit RGB images, each pixel provides 3 embeddable carrier bits (Red LSB, Green LSB, Blue LSB).

### 2.2 RGBA Images (Transparency Protection)
Many PNG images contain an Alpha channel (transparency).
- Modifying the Alpha channel often causes visible halo artifacts, destroys transparent backgrounds, or risks data loss if the image is saved by tools that flatten alpha planes.
- **StegoVault Strategy**: In RGBA mode, StegoVault embeds exclusively into the Red, Green, and Blue channels and leaves the Alpha channel completely untouched.

---

## 3. Capacity Calculation

Let an image have width $W$ and height $H$ in pixels:
1. Total Usable Color Channels:
   $$N_{\text{channels}} = W \times H \times 3$$
2. Total Raw Byte Capacity:
   $$C_{\text{raw}} = \left\lfloor \frac{N_{\text{channels}}}{8} \right\rfloor$$
3. StegoVault Protocol Overhead:
   $$\text{Overhead} = 8\text{ bytes (Magic)} + 4\text{ bytes (Length)} = 12\text{ bytes}$$
4. Maximum Usable Message Capacity:
   $$C_{\text{usable}} = \max\left(0, \left\lfloor \frac{W \times H \times 3}{8} \right\rfloor - 12\right) \text{ bytes}$$

---

## 4. Container Structure & Carrier Detection

```text
┌─────────────────────────┬────────────────────────┬────────────────────────┐
│  Magic Header (8 bytes) │ Payload Length (4 B)   │  Message Data (N B)    │
│  b"STEGOV01"            │ Big-endian uint32 (>I) │  Encrypted Bytes       │
└─────────────────────────┴────────────────────────┴────────────────────────┘
```

1. **Carrier Verification (`has_payload`)**:
   - Reads the first 64 bits to check if they match `b"STEGOV01"`.
   - Reads the next 32 bits to extract declared length $L$.
   - Validates that $L \le C_{\text{usable}}$.
   - If both checks pass, `has_payload()` returns `True`.

---

## 5. Image Fidelity Metrics (MSE & PSNR)

To measure the degree of degradation between cover image $I_{\text{orig}}$ and stego image $I_{\text{stego}}$:

### 5.1 Mean Squared Error (MSE)
$$\text{MSE} = \frac{1}{M \times N \times C} \sum_{x=0}^{M-1} \sum_{y=0}^{N-1} \sum_{c=0}^{C-1} \left(I_{\text{orig}}(x, y, c) - I_{\text{stego}}(x, y, c)\right)^2$$
- Lower MSE indicates higher fidelity.
- For 1-bit LSB replacement, each changed pixel channel contributes $(\pm 1)^2 = 1$, resulting in $\text{MSE} < 1.0$ under normal payload sizes.

### 5.2 Peak Signal-to-Noise Ratio (PSNR)
$$\text{PSNR} = 10 \cdot \log_{10}\left(\frac{255^2}{\text{MSE}}\right) = 20 \cdot \log_{10}\left(\frac{255}{\sqrt{\text{MSE}}}\right) \quad (\text{measured in decibels, dB})$$

| PSNR Value | Perceptual Quality | Security Interpretation |
|---|---|---|
| **$\ge 60\text{ dB}$** | Pristine / Imperceptible | Excellent cover fidelity; undetectable to human eye |
| **$45 - 60\text{ dB}$** | Very High Fidelity | Standard LSB steganographic quality |
| **$35 - 45\text{ dB}$** | Acceptable | May exhibit faint noise in solid color regions |
| **$< 30\text{ dB}$** | Visible Distortion | Inadvisable for covert transmission |

---

## 6. Academic Steganalysis Notice

While a high PSNR confirms human visual imperceptibility, **it does not guarantee resistance against statistical steganalysis**:
1. **Sample Pair Analysis (SPA)**: Heavy payload embedding ($\approx 100\%$ capacity) flattens natural pixel parity distributions, which statistical tools can detect.
2. **Lossy Compression Sensitivity**: JPEG compression, web transcoding, and social media image optimizers discard LSBs, destroying embedded payloads. PNG and BMP lossless carriers must be preserved during transmission.
