# Gianfi // minimal-website

> A collection of cryptographic utilities that run entirely in your browser.  
> No server, no tracking, no data leaves your device.

**Live site:** https://giahtml.github.io/minimal-website/

---

## Table of contents

- [What is this](#what-is-this)
- [Features](#features)
- [Tools](#tools)
  - [AES-256-GCM](#aes-256-gcm)
  - [RSA-OAEP](#rsa-oaep)
  - [ML-KEM-768 (Post-Quantum)](#ml-kem-768-post-quantum)
  - [QR Crypto](#qr-crypto)
- [Security model](#security-model)
- [Tech stack](#tech-stack)
- [Project structure](#project-structure)
- [Run locally](#run-locally)
- [Deploy on GitHub Pages](#deploy-on-github-pages)
- [Self-hosting the libraries](#self-hosting-the-libraries)
- [Browser support](#browser-support)
- [Limitations](#limitations)
- [License](#license)

---

## What is this

**Gianfi // minimal-website** is a static, client-side web application that groups several cryptographic utilities in a single, minimal interface. Everything — key generation, encryption, decryption, QR generation and scanning — happens **locally in the browser** using the native [Web Crypto API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API) and audited JavaScript libraries.

There is **no backend**. No message, password or key is ever transmitted to a server.

The site is also installable as a **Progressive Web App (PWA)** on Android, iOS and desktop.

---

## Features

- 🔐 **AES-256-GCM** symmetric encryption with password (PBKDF2-SHA256, 250 000 iterations)
- 🔑 **RSA-OAEP** (2048-bit) asymmetric encryption with public/private key pairs
- ⚛️ **ML-KEM-768** (FIPS 203) post-quantum key encapsulation
- 📱 **QR Crypto** — encrypt a message into a QR code and decrypt it by scanning
- 🖼️ **Load QR from gallery** — decrypt a QR saved as an image, without using the camera
- 🌐 **Offline-first** — service worker caches all assets after the first load
- 🎨 Dark, minimal, developer-friendly UI (JetBrains Mono + Inter)
- 🚫 **Zero dependencies at runtime** — libraries are self-hosted in the repo

---

## Tools

### AES-256-GCM

Symmetric encryption with a password. The key is derived from the password using **PBKDF2-SHA256** with 250 000 iterations and a random 16-byte salt. A random 12-byte IV is used for each encryption.

**Payload format (Base64):**
