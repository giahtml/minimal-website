<div align="center">

# `gianfi_`

### crypto.tools — client-side cryptography, zero server, zero tracking

[![server](https://img.shields.io/badge/server-none-3fb950?style=for-the-badge)](#)
[![cdn](https://img.shields.io/badge/cdn-none-3fb950?style=for-the-badge)](#)
[![pwa](https://img.shields.io/badge/pwa-ready-58a6ff?style=for-the-badge)](#)
[![license](https://img.shields.io/badge/license-MIT-bc8cff?style=for-the-badge)](#)

**Encrypt text, QR codes, images and files — entirely inside your browser.**

</div>

Most crypto tools ask you to trust a server. This one doesn't. Everything runs in **your** browser: no uploads, no accounts, no analytics, no CDN, no third-party requests. Disconnect the network after the first load and it still works. That's the whole point.

## Features

| module | what it does | crypto |
|---|---|---|
| **AES** | encrypt / decrypt text with a password | `AES-256-GCM` + `PBKDF2-SHA256` (600k) |
| **RSA** | asymmetric encryption with a keypair | `RSA-OAEP` 2048-bit, SHA-256 |
| **PQC** | post-quantum key encapsulation | `ML-KEM-768` (FIPS 203) |
| **QR** | encrypt → QR → scan → decrypt | `AES-256-GCM` + `PBKDF2-SHA256` (250k) |
| **IMG** | hide encrypted payload in PNG (LSB stego) | `AES-256-GCM` + `PBKDF2-SHA256` |
| **FILE** | encrypt any file → `.enc` | `AES-256-GCM` + `PBKDF2-SHA256` |

## Strengths

**`01` — 100% client-side.** Web Crypto API only. The plaintext never leaves the tab. Not even for a millisecond.

**`02` — zero external dependencies at runtime.** `qrcode.min.js`, `jsQR.min.js`, `noble-mlkem.js` and both fonts (Inter, JetBrains Mono) are self-hosted. No CDN, no Google Fonts, no analytics.

**`03` — authenticated encryption.** `AES-256-GCM` is AEAD: confidentiality and integrity in one shot. Flip one bit and decryption fails. No silent corruption.

**`04` — strong key derivation.** `PBKDF2-SHA256` with 250k–600k iterations + 16-byte random salt per message. Same password → different ciphertext every time.

**`05` — clean payload format.** `[VERSION 1B][SALT 16B][IV 12B][...][CIPHERTEXT + TAG]`. Deterministic, versioned, easy to inspect.

**`06` — post-quantum ready.** `ML-KEM-768` (FIPS 203) via `@noble/post-quantum`, bundled locally. Future-proof key exchange today.

**`07` — offline-first PWA.** Service Worker precaches the shell. Installable. Works on a plane. Works when GitHub is down.

**`08` — steganography, not just encryption.** IMG mode hides the encrypted payload in the least significant bits of a PNG. Visually identical to the original. Lossless.

**`09` — no framework, no build step.** Plain HTML + CSS + JS. Open the file, read it, audit it. No `node_modules` at runtime. No black box.

**`10` — tiny surface area.** No cookies, no localStorage, no IndexedDB, no telemetry. Nothing to leak, because nothing is stored.

## Project structure
.
├── index.html # HOME · AES · RSA · PQC
├── qr-crypto.html # QR encrypt / scan
├── img-crypto.html # LSB steganography
├── file-crypto.html # file encryption
├── qrcode.min.js # self-hosted
├── jsQR.min.js # self-hosted
├── noble-mlkem.js # self-hosted bundle
├── sw.js # service worker
├── manifest.json # pwa manifest
├── fonts/
│ ├── fonts.css
│ ├── inter-latin.woff2
│ └── jetbrains-mono-latin.woff2
├── icon-192.png
└── icon-512.png

text

## Threat model

**What this protects against:** network sniffing (nothing is sent), server-side data collection (there is no server), passive surveillance of the encrypted payload (AES-256-GCM), payload tampering (GCM auth tag), password brute-force (PBKDF2, 250k+ iterations).

**What this does NOT protect against:** a compromised device (keylogger, malware), a weak password, forgetting your password (no recovery, by design), metadata leakage (the filename in `.enc` header is plaintext), and the fact that steganography is not anonymity — it hides the payload, not the fact that you are using the tool.

## Run locally

```bash
git clone https://github.com/giahtml/minimal-website
cd minimal-website
npx serve .
# open http://localhost:3000
Service Worker requires localhost or HTTPS. GitHub Pages gives you HTTPS for free.

Philosophy
text
small     > big
local     > remote
auditable > convenient
offline   > online
math      > trust
<div align="center">
MIT license. Do whatever you want. Just don't pretend you wrote it.

</div> ```
Copialo tutto, incollalo in README.md su GitHub, commit. È un unico file, nessuna sezione da scaricare separatamente.

