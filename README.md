# Kaleeswaran M — Portfolio Website (Full-Stack)

Personal portfolio built with **React + Vite** (frontend) and **Node.js + Express + PostgreSQL (Prisma ORM) + Nodemailer** (backend).

## Project Structure

- `src/` — React 19 + Framer Motion frontend (`Hero`, `About`, `Projects`, `Contact`, `Footer`)
- `public/` — Custom `KM` gold SVG favicon, Open Graph image, and `Kaleeswaran_M_Resume.pdf`
- `backend/` — Express REST API with PostgreSQL + Prisma ORM persistence, Nodemailer SMTP delivery, bounded email retries, rate limiting, and JWT admin auth
- `vercel.json` — Vercel frontend deployment and security headers
- `render.yaml` — Render backend deployment blueprint

## Local Development

### 1. Backend (`backend/`)
```bash
cd backend
cp .env.example .env
# Edit .env with PostgreSQL DATABASE_URL, Gmail SMTP App Password, JWT_SECRET, and ADMIN_PASSWORD
npm install
npm run prisma:generate
npm run prisma:migrate
npm test
npm start
```

### 2. Frontend (root)
```bash
cp .env.example .env
npm install
npm run lint
npm run build
npm run dev
```

## Production Deployment

### Option A — All-in-One on Vercel (Recommended for Immediate Contact Delivery)
The root `api/contact.js`, `api/health.js`, and `api/health/email.js` files deploy as Vercel Serverless Functions automatically.
1. In **Vercel → Project → Settings → Environment Variables**, add:
   - `SMTP_HOST=smtp.gmail.com`
   - `SMTP_PORT=587`
   - `SMTP_SECURE=false`
   - `SMTP_USER=<your-gmail-address>`
   - `SMTP_PASS=<your-16-char-gmail-app-password>`
   - `CONTACT_SENDER_EMAIL=<your-gmail-address>`
   - `CONTACT_RECEIVER_EMAIL=<your-gmail-address>`
   - *(Optional)* `DATABASE_URL=<postgres-connection-string>` to also persist submissions in PostgreSQL.
   - *(Optional)* `DIAGNOSTIC_TOKEN=<random-secret>` to authorize `GET /api/health/email`.
2. Redeploy on Vercel. Keep `VITE_API_BASE_URL` unset so the frontend calls `/api/contact` on the same domain.

### Option B — Separate Render Backend (`backend/`) + Vercel Frontend
1. **Database (PostgreSQL — Neon / Supabase / Render PostgreSQL):** Create a database, copy the connection string to `DATABASE_URL`, and run `npm run prisma:deploy`.
2. **Email (Gmail SMTP):** Enable 2-Step Verification on your Google Account, generate a 16-character App Password, and set `SMTP_USER`, `SMTP_PASS`, `CONTACT_SENDER_EMAIL`, and `CONTACT_RECEIVER_EMAIL`.
3. **Backend (Render):** Deploy `backend/` using `render.yaml` (`npm install && npm run prisma:generate && npm run prisma:deploy` / `npm start`, health check `/api/health`) and configure all environment variables including `CORS_ORIGINS=https://your-vercel-domain.vercel.app`.
4. **Frontend (Vercel):** Deploy the root directory (`npm run build`, output `dist`) with `VITE_API_BASE_URL=https://your-render-backend.onrender.com`.
