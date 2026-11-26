# Snip.AI — Autonomous URL Shortener & Link Intelligence Platform

An ultra-fast, modern AI-native URL shortener built with Node.js, Express, React 19, Vite, and Tailwind CSS. Features contextual AI slug recommendations, automated safety checks, and real-time click stream telemetry.

---

## ✨ Features

- **Autonomous AI Slug Suggester**: Automatically analyzes destination URLs to suggest relevant, human-friendly, high-converting slug aliases.
- **Deep Link Intelligence & Safety**: Automatically classifies links into categories (Developer Tools, Generative AI, Media, Docs, etc.) and runs protocol and domain safety checks.
- **Resilient Dual-Mode Storage**:
  - Connects to MongoDB when available via Mongoose.
  - Automatically falls back to persistent atomic local file storage (`backend/data/urls.json`) when a MongoDB daemon is not running.
- **Instant 302 Redirection**: Sub-15ms edge routing with atomic visit history logging.
- **Real-Time Telemetry Dashboard**: Track live clicks, filter by categories, and search across links in real time.
- **Holographic QR Codes**: Instant QR code preview with one-click copy and download for every shortened link.
- **Cyberpunk AI Design**: Dark glassmorphic aesthetic with ambient aurora gradients, responsive layout, and spring micro-animations powered by Framer Motion.

---

## 🚀 Quick Start

### 1. Prerequisites
- **Node.js**: v18 or higher (tested on Node v25)
- **npm** or **pnpm**

### 2. Installation

Clone the repository:
```bash
git clone https://github.com/Anubhav9415/url-Shorten.git
cd url-Shorten
```

Install backend dependencies:
```bash
cd backend
npm install
```

Install frontend dependencies:
```bash
cd ../frontend
npm install
```

### 3. Build & Run

Build the frontend:
```bash
cd frontend
npm run build
```

Start the backend server:
```bash
cd ../backend
npm start
```

The application is now live at:
👉 **http://localhost:8001**

---

## 🛠️ Tech Stack

- **Frontend**: React 19, Vite 8, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Backend**: Node.js, Express 5, Mongoose 9, Helmet, Express Rate Limit, NanoID
- **Storage**: MongoDB with zero-dependency persistent JSON fallback

---

## 📄 License
ISC License © 2026 Anubhav Mishra
