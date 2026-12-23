# Kaleeswaran M — Portfolio Website (Full-Stack)

Personal portfolio separated cleanly into `frontend/` (**React + Vite**) and `backend/` (**Node.js + Express + SQLite + Prisma ORM + Nodemailer**).

## Project Structure

- `frontend/` — React 19 + Framer Motion portfolio UI (`src/`, `public/`, `index.html`, `vite.config.js`, `.env.example`)
- `backend/` — Express REST API (`src/`), Prisma schema & migrations (`prisma/`, with PostgreSQL backup in `prisma/migrations_postgres_backup/`), standalone SQLite schema (`sql/schema.sql`), and unit/SQL/E2E tests (`tests/`)
- `render.yaml` — Render backend deployment blueprint (`rootDir: backend`)

## Local Development

### 1. Backend (`backend/`)
```bash
cd backend
cp .env.example .env
# Edit .env with DATABASE_URL="file:./dev.db", Gmail SMTP App Password, JWT_SECRET, and ADMIN_PASSWORD
npm install
npm run prisma:generate
npm run prisma:deploy
npm test
npm run dev
```

### 2. Frontend (`frontend/`)
```bash
cd frontend
cp .env.example .env
npm install
npm run lint
npm run build
npm run dev
```

## Production Deployment

1. **Email (Gmail SMTP):** Enable 2-Step Verification on your Google Account, generate a 16-character App Password, and set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_SECURE=false`, `SMTP_USER`, `SMTP_PASS`, `CONTACT_SENDER_EMAIL`, and `CONTACT_RECEIVER_EMAIL`.
2. **Backend (Render):** Deploy `backend/` using `render.yaml` (`npm install && npm run prisma:generate && npm run prisma:deploy` / `npm start`, health check `/api/health`) and configure environment variables including `CORS_ORIGINS=<your-frontend-url>`. Note: if using SQLite on Render, attach a Persistent Disk or switch `DATABASE_URL` to a hosted DB.
3. **Frontend (Vercel / Static Host):** Set the project **Root Directory** to `frontend`, build with `npm run build` (`dist/`), and set `VITE_API_BASE_URL=https://your-render-backend.onrender.com`.
