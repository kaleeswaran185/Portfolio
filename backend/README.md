# Portfolio Backend API (PostgreSQL + Prisma)

Node.js, Express, PostgreSQL (Prisma ORM), and Nodemailer backend for Kaleeswaran M's portfolio website.

## Database Schema

- `admins` (`id`, `email`, `password_hash`, `created_at`, `updated_at`)
- `contacts` (`id`, `name`, `email`, `subject`, `message`, `message_hash`, `status`: `NEW | READ | REPLIED | ARCHIVED`, `created_at`, `updated_at`)
- `email_notifications` (`id`, `contact_id`, `status`: `PENDING | SENT | FAILED`, `attempts`, `last_error`, `sent_at`, `next_retry_at`, `message_id`, `created_at`, `updated_at`)

## Setup

1. Ensure PostgreSQL is running and create the database:
   ```sql
   CREATE DATABASE kaleeswaran_portfolio;
   ```
2. Copy `.env.example` to `.env` and set `DATABASE_URL`, Gmail SMTP App Password variables, `JWT_SECRET`, and `ADMIN_PASSWORD`.
3. Install dependencies, generate Prisma Client, and run the initial migration:
   ```bash
   npm install
   npx prisma generate
   npx prisma migrate deploy
   ```
4. Run PostgreSQL integration tests:
   ```bash
   npm test
   ```
5. Start the server:
   ```bash
   npm start
   ```
# Portfolio Backend API

Node.js, Express, PostgreSQL (Prisma ORM), and Nodemailer backend for Kaleeswaran M's portfolio website.

## Features

- `GET /api/health` — Database (`SELECT 1`) and SMTP configuration health check.
- `POST /api/contact` — Validates & sanitizes visitor messages, blocks spam via honeypot + rate limiting + duplicate detection, persists `Contact` + `EmailNotification` rows in PostgreSQL, and sends HTML/text notification emails via SMTP (`replyTo` set to visitor email).
  - Returns `201` (`deliveryStatus: "sent"`) when saved and accepted by SMTP.
  - Returns `202` (`deliveryStatus: "pending"`) when saved in PostgreSQL but SMTP fails, and retries with bounded exponential backoff (`EMAIL_MAX_RETRIES`).
- `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` — Rate-limited admin authentication using `bcryptjs` and HTTP-only JWT cookies (no public registration endpoint).
- `GET /api/contact`, `GET /api/contact/:id`, `PATCH /api/contact/:id`, `DELETE /api/contact/:id` — Admin-protected message inbox management (`NEW`, `READ`, `REPLIED`, `ARCHIVED`).

## Setup

1. Copy `.env.example` to `.env` and fill in your PostgreSQL `DATABASE_URL`, Gmail SMTP App Password, `JWT_SECRET`, and `ADMIN_PASSWORD`.
2. Install dependencies & generate Prisma Client:
   ```bash
   npm install
   npm run prisma:generate
   ```
3. Run database migrations:
   ```bash
   npm run prisma:migrate
   ```
4. Run automated tests:
   ```bash
   npm test
   ```
5. Start server:
   ```bash
   npm start
   ```
