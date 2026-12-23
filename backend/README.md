# Portfolio Backend API

Node.js, Express, SQLite (Prisma ORM), and Nodemailer backend for Kaleeswaran M's portfolio website.

## Features

- `GET /api/health` — Database (`SELECT 1`) and SMTP configuration health check.
- `GET /api/health/email` — Admin-protected live SMTP transport verification check.
- `POST /api/contact` — Validates & sanitizes visitor messages, blocks spam via honeypot + rate limiting + duplicate detection, persists `Contact` + `EmailNotification` rows in SQLite, and sends HTML/text notification emails via SMTP (`replyTo` set to visitor email).
  - Returns `201` (`deliveryStatus: "sent"`) when saved and accepted by SMTP.
  - Returns `202` (`deliveryStatus: "pending"`) when saved in SQLite but SMTP fails, and retries with bounded exponential backoff (`EMAIL_MAX_RETRIES`).
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` — Rate-limited admin authentication using `bcryptjs` and HTTP-only JWT cookies (no public registration endpoint).
- `GET /api/contact`, `GET /api/contact/:id`, `PATCH /api/contact/:id`, `DELETE /api/contact/:id` — Admin-protected message inbox management (`NEW`, `READ`, `REPLIED`, `ARCHIVED`).

## Setup

1. Copy `.env.example` to `.env` and fill in `DATABASE_URL="file:./dev.db"`, Gmail SMTP App Password, `JWT_SECRET`, and `ADMIN_PASSWORD`.
2. Install dependencies & generate Prisma Client:
   ```bash
   npm install
   npm run prisma:generate
   ```
3. Run database migrations:
   ```bash
   npm run prisma:deploy
   ```
4. Run automated tests:
   ```bash
   npm test
   ```
5. Start server:
   ```bash
   npm start
   ```
