# Steganalysis in StegoVault

StegoVault incorporates an Advanced Steganalysis Dashboard to help users understand the statistical visibility of their hidden payloads. It is critical to distinguish between **Cryptography** (which provides confidentiality) and **Steganography** (which provides concealment).

## 1. Important Limitations

Statistical indicators **do not definitively prove** the presence or absence of hidden data. 
- A high Chi-Square value does not guarantee an image is "clean", as advanced steganography (like matrix embedding) can evade it.
- A low Chi-Square value does not guarantee an image contains a payload; certain noise or synthetic generation methods can naturally produce uniform parity distributions.

StegoVault's steganographic mechanism (Least Significant Bit insertion) alters the mathematical properties of the carrier image. When the payload utilizes a high percentage of the carrier's capacity, these statistical alterations become detectable.

## 2. Implemented Metrics

### A. Shannon Entropy
Shannon Entropy calculates the average uncertainty or randomness of the pixel values in an image.
- **Range:** 0.0 to 8.0 (for 8-bit channels).
- **Interpretation:** Encrypted data is indistinguishable from random noise. Therefore, replacing normal LSBs (which have some inherent structure) with encrypted bits raises the overall entropy of the image. Extremely high entropy (near 8.0) suggests heavy compression or a very large encrypted payload.

### B. Chi-Square (X²) Statistical Indicator
The Chi-Square test is a classic steganalysis technique targeting LSB embedding (e.g., the Westfeld-Pfitzmann attack).
- **Mechanism:** In natural images, the frequencies of adjacent pixel values ($2i$ and $2i+1$) are often unequal. LSB embedding toggles the lowest bit randomly, equalizing the frequencies of $2i$ and $2i+1$. 
- **Interpretation:** StegoVault computes the theoretical Chi-Square deviation against the "equal pair" hypothesis. 
  - **HIGHER INDICATION:** The ratio is very close to 1.0, strongly suggesting that pixel parity has been artificially equalized by a random payload.
  - **LOW INDICATION:** The pairs deviate significantly, typical of natural, unmodified photographs.

### C. LSB Zero/One Ratio
Extracts the 0th bitplane of the image and counts the frequency of `0`s versus `1`s.
- **Interpretation:** Because StegoVault encrypts payloads using AES-256-GCM before embedding, the resulting bitstream is pseudo-random. A highly utilized stego-image will force the LSB plane toward an exact 50.0% / 50.0% distribution. Natural images often deviate from perfect parity balance.

### D. RGB Pixel Frequency Histograms
Visualizes the exact count of each pixel intensity (0-255) for the Red, Green, and Blue channels.
- **Interpretation:** Steganalysis often involves looking for "Pairs of Values" (PoV) anomalies in the histogram. Extensive LSB steganography causes adjacent histogram bars (e.g., 0 and 1, 2 and 3) to flatten and become equal in height.

### E. Fidelity Metrics (MSE & PSNR)
When the original cover image is provided alongside the stego-image, StegoVault calculates the mathematical distortion.
- **Mean Squared Error (MSE):** The average squared difference between original and stego pixels. Values below 1.0 indicate virtually no perceptible change.
- **Peak Signal-to-Noise Ratio (PSNR):** A logarithmic metric of quality. 
  - PSNR > 50 dB: Modification is visually imperceptible.
  - *Note:* High PSNR guarantees visual stealth against the human eye, but does *not* protect against mathematical attacks like Chi-Square.

## 3. Best Practices for Stealth
If evading statistical detection is a requirement, users must:
1. **Minimize Payload Size:** Keep the encrypted message extremely small compared to the total capacity of the image (e.g., < 5% utilization).
2. **Avoid Uniform Carriers:** Do not use images with large areas of flat, solid colors (like logos or vector art). Use noisy, high-frequency natural photographs.
