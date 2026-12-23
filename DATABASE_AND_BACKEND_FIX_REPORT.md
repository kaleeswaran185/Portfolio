# Database & Backend Fix Report

**Project:** `D:\Portfolio`  
**Date:** 2026-12-23  
**Status:** **Blocked on missing PostgreSQL server installation and unconfigured `backend/.env` credentials**

---

## 1. Issues Identified

1. **PostgreSQL Is Not Installed on This Windows System**
   - `Get-CimInstance Win32_Service` matching `postgres|pg|edb`: no service found.
   - Standard installation directories (`C:\Program Files\PostgreSQL`, `C:\Program Files (x86)\PostgreSQL`, `C:\PostgreSQL`, `%LOCALAPPDATA%\Programs\PostgreSQL`): none exist.
   - Windows Registry (`HKLM:\SOFTWARE\PostgreSQL`, `Uninstall` keys): no PostgreSQL entries found.
   - Executable search (`psql.exe`, `postgres.exe` across `C:\` and `D:\`): none found.
   - `wsl -l -v`: WSL is not installed.
   - `winget list --name postgres`: `No installed package found matching input criteria.`
   - TCP ports `5432–5436` and `5000`: no process listening.
2. **`backend/.env` Contains Template Placeholders**
   - `backend/.env` exists, but sensitive/required fields are still set to placeholder strings from `backend/.env.example`:
     - `DATABASE_URL` still uses `YOUR_POSTGRES_PASSWORD` at `localhost:5432/kaleeswaran_portfolio`.
     - `SMTP_USER` / `CONTACT_SENDER_EMAIL` / `CONTACT_RECEIVER_EMAIL` still use `your-gmail-address@gmail.com`.
     - `SMTP_PASS` still uses placeholder `your-google-app-password` (length 24).
     - `JWT_SECRET` still uses placeholder `replace-with-a-long-random-64-char-secret`.
     - `ADMIN_PASSWORD` still uses placeholder `replace-with-a-strong-admin-password`.
3. **Administrator Elevation Unavailable in Current Session**
   - `IsAdministrator=False`: installing PostgreSQL as a Windows service requires an elevated Administrator PowerShell prompt.

---

## 2. Root Causes

- **Prisma `P1001` (`Can't reach database server at localhost:5432`):** There is no PostgreSQL server installed or running on port `5432` (or any alternate port) on this machine, and `DATABASE_URL` in `backend/.env` still points to `localhost:5432` with the placeholder password.
- **Backend Startup Failure (`node src/server.js` exit code `1`):** [backend/src/server.js](backend/src/server.js) calls `connectDatabase(env.databaseUrl)` before `app.listen()`, which fails immediately when PostgreSQL is unreachable at `localhost:5432`.

---

## 3. Changes Performed

- Audited Windows services, registry, drives, WSL, `winget`, TCP ports, and redacted `backend/.env` configuration.
- Verified `backend/prisma/schema.prisma` and `backend/prisma/migrations/` without altering schema or resetting any database.
- Generated this diagnostic report at `DATABASE_AND_BACKEND_FIX_REPORT.md`.

---

## 4. PostgreSQL Configuration

| Check | Result |
|---|---|
| PostgreSQL Service | Not installed |
| Listening Port (`5432–5436`) | None listening |
| `psql.exe` / `postgres.exe` | Not found on `C:\` or `D:\` |
| Available via `winget` | `PostgreSQL.PostgreSQL.17` (`17.12-4`), `PostgreSQL.PostgreSQL.18` (`18.7-4`) |
| Current `backend/.env` `DATABASE_URL` | `postgresql://postgres:[REDACTED]@localhost:5432/kaleeswaran_portfolio?schema=public` (placeholder password) |

---

## 5. Prisma Migration Results

| Command | Result | Notes |
|---|---|---|
| `npx prisma validate --schema prisma/schema.prisma` | **Passed** | Schema is valid |
| `npx prisma generate --schema prisma/schema.prisma` | **Passed** | Generated Prisma Client `v6.19.3` |
| `npx prisma migrate status --schema prisma/schema.prisma` | **Failed (`P1001`)** | `Can't reach database server at localhost:5432` |
| `npx prisma migrate deploy` | **Blocked** | Requires live PostgreSQL connection |

---

## 6. Backend Startup Results

- Executed `node src/server.js` in `D:\Portfolio\backend`:
  - **Exited with code `1`**: `Failed to start portfolio backend` — `Can't reach database server at localhost:5432`.
  - `/api/health` and `/api/health/email` could not be queried against the live server process because startup aborted on `P1001`.

---

## 7. Test Results

| Suite | Command | Result | Scope / Conditions |
|---|---|---|---|
| Frontend Lint | `cd frontend && npm run lint` | **Passed** (`0` warnings, `0` errors across 19 files) | Real static analysis |
| Frontend Build | `cd frontend && npm run build` | **Passed** (`545ms`) | Real Vite production build (`frontend/dist/`) |
| SQL & Schema Sync | `cd backend && npm test` (`sql.test.js`) | **Passed** (`1/1`) | Real check verifying `schema.prisma`, `migration.sql`, and `sql/schema.sql` match |
| Backend Unit & Integration | `cd backend && npm test` (`contact.test.js`) | **Passed** (`11/11`) | Uses **in-memory Prisma test double** and **mock Nodemailer transport** (not real PostgreSQL or real Gmail SMTP) |
| Full-Stack E2E | `cd backend && npm test` (`e2e.test.js`) | **Passed** (`1/1`) | Real Vite preview (`frontend/dist`) + real Express HTTP/CORS, backed by **in-memory Prisma** and **mock Nodemailer** |
| Real PostgreSQL Connectivity | `prisma migrate status` / `node src/server.js` | **Failed (`P1001`)** | PostgreSQL server not installed/running |

---

## 8. Remaining Blockers & Exact Manual Steps Required

### Option A — Install PostgreSQL Locally on Windows (Requires Administrator)

1. Open **Windows PowerShell as Administrator** and run:
   ```powershell
   winget install --id PostgreSQL.PostgreSQL.17 --exact --accept-package-agreements --accept-source-agreements
   ```
   During installation (or via `--custom` / GUI installer), set a strong password for the `postgres` superuser and keep port `5432`.

2. Verify the service is running and port `5432` is listening (in PowerShell):
   ```powershell
   Get-Service *postgres*
   Get-NetTCPConnection -LocalPort 5432 -State Listen
   ```

3. Create the `kaleeswaran_portfolio` database (replacing `<PG_BIN>` with the installed path, e.g. `C:\Program Files\PostgreSQL\17\bin`):
   ```powershell
   & "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h localhost -p 5432 -c "CREATE DATABASE kaleeswaran_portfolio;"
   ```

4. Update `D:\Portfolio\backend\.env` with your actual credentials (never share or commit `.env`):
   - Replace `YOUR_POSTGRES_PASSWORD` in `DATABASE_URL` with your `postgres` password (URL-encode any special characters like `@`, `#`, `%`).
   - Replace `SMTP_USER`, `SMTP_PASS` (16-char Google App Password), `CONTACT_SENDER_EMAIL`, `CONTACT_RECEIVER_EMAIL`.
   - Replace `JWT_SECRET` and `ADMIN_PASSWORD` with strong secrets.

5. Apply Prisma migrations and start the backend:
   ```powershell
   cd D:\Portfolio\backend
   npx prisma migrate status
   npx prisma migrate deploy
   npm run dev
   ```

6. Verify live endpoints:
   ```powershell
   Invoke-RestMethod http://localhost:5000/api/health
   ```

### Option B — Use Free Cloud PostgreSQL Instead of Local Installation (No Admin Required)

1. Create a free PostgreSQL database on **Neon.tech**, **Supabase**, or **Render PostgreSQL**.
2. Paste its SSL connection string into `DATABASE_URL` in `D:\Portfolio\backend\.env` (plus real Gmail SMTP, `JWT_SECRET`, and `ADMIN_PASSWORD`).
3. Run `npx prisma migrate deploy` and `npm run dev` in `D:\Portfolio\backend`.
