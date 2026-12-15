# Gianfi_ — Cryptographic Tools

A collection of lightweight, privacy-oriented cryptographic utilities that run entirely in your browser. No server, no account, no tracking: your messages, keys, images and files never leave your device.

The site is a **Progressive Web App (PWA)**: installable, offline-ready, and self-hosted (no CDN, no third-party requests).

---

## Features

### AES-256-GCM
Symmetric encryption with a password. Uses **AES-256-GCM** for authenticated encryption and **PBKDF2-SHA256** (600k iterations) to derive the key.
- Encrypt / decrypt text
- Same schema used across the whole site

### RSA-OAEP
Asymmetric encryption with a 2048-bit key pair (RSA-OAEP, SHA-256). Useful for short messages and key exchange.

### ML-KEM-768 (post-quantum)
Key encapsulation mechanism standardized in **FIPS 203**. Uses the self-hosted `@noble/post-quantum` bundle. Establishes a shared secret that can be used as an AES-256 key.

### QR Crypto
Encrypt a message and generate a QR code. The recipient scans it, enters the same password, and decrypts.
- Generate QR from encrypted payload
- Scan with camera or load from image
- Manual payload paste
- AES-256-GCM + PBKDF2-SHA256 (250k iterations)

### Image Crypto (LSB steganography)
Hide an encrypted message inside the least significant bits of a PNG image. The output looks like the original photo but contains the encrypted payload.
- Hide / reveal modes
- AES-256-GCM + PBKDF2-SHA256
- PNG output (lossless, required for LSB)

### File Crypto
Encrypt any file with a password and download a `.enc` file. The recipient needs the same password to decrypt it.
- AES-256-GCM + PBKDF2-SHA256
- Original filename preserved in the payload
- Max file size: 100 MB

---

## Privacy

- **100% client-side**: all cryptography runs in the browser via the Web Crypto API.
- **No server**: nothing is uploaded, stored, or logged.
- **No CDN**: libraries and fonts are self-hosted.
- **Zero knowledge**: we cannot read your data or recover your password.
- **No analytics, no cookies, no tracking.**

> **Note:** pitch-shift / voice alteration is not implemented. The site focuses on encryption, QR, steganography and file tools.

---

## Tech stack

- Plain HTML, CSS, JavaScript (no framework, no build step at runtime)
- Web Crypto API (`AES-GCM`, `RSA-OAEP`, `PBKDF2`)
- [`@noble/post-quantum`](https://github.com/paulmillr/noble-post-quantum) (self-hosted bundle) for ML-KEM-768
- [`qrcode-generator`](https://github.com/kazuhikoarase/qrcode-generator) and [`jsQR`](https://github.com/cozmo/jsQR) (self-hosted)
- Service Worker + Web App Manifest for PWA support
- Self-hosted fonts (Inter, JetBrains Mono)

---

## Project structure

