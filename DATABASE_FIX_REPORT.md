# PostgreSQL P1001 & Backend Startup Diagnosis Report

**Project:** `D:\Portfolio`  
**Generated:** 2026-12-23  
**Outcome:** **Stopped at exact root-cause blockers (PostgreSQL is not installed on this Windows machine, Administrator elevation is required to install it, and `D:\Portfolio\backend\.env` contains template placeholders).**

---

## 1. Actual Root Cause

1. **PostgreSQL Is Not Installed on Windows**
   - `Get-Service *postgres*` returned **0 services**.
   - `Get-NetTCPConnection -LocalPort 5432,5433,5434,5435 -State Listen` returned **no listening ports**.
   - `winget list --name postgres` returned **`No installed package found matching input criteria.`**.
   - Recursive searches across `C:\` and `D:\` (up to depth 4) for `pg_ctl.exe`, `psql.exe`, `postgres.exe`, and `*pg*`, as well as Windows Registry (`HKLM:\SOFTWARE\PostgreSQL` and Uninstall keys) and WSL (`wsl -l -v`), found **no PostgreSQL installation**.
   - Because no PostgreSQL server exists on `localhost:5432`, Prisma immediately fails with `P1001: Can't reach database server at localhost:5432`.
2. **`D:\Portfolio\backend\.env` Still Uses Template Placeholders**
   - `HasPlaceholderDbPass = True` (`YOUR_POSTGRES_PASSWORD`)
   - `HasPlaceholderSmtpUser = True` (`your-gmail-address@gmail.com`)
   - `HasPlaceholderSmtpPass = True` (`your-google-app-password`)
   - `HasPlaceholderJwt = True` (`replace-with-a-long-random-64-char-secret`)
   - `HasPlaceholderAdminPass = True` (`replace-with-a-strong-admin-password`)
3. **Administrator Elevation Required for Local Installation**
   - Current shell elevation check returned `IsAdministrator=False`. Installing PostgreSQL as a Windows service (`PostgreSQL.PostgreSQL.17`) requires running PowerShell as Administrator.

---

## 2. Diagnostic Summary

| Check | Command | Result |
|---|---|---|
| PostgreSQL Windows Service | `Get-Service *postgres*` | **Not found** (no service installed) |
| Port `5432` (and `5433–5435`) | `Get-NetTCPConnection -LocalPort 5432 -State Listen` | **Not listening** |
| Installed Packages | `winget list --name postgres` | **No installed package found** |
| Binaries (`psql.exe` / `pg_ctl.exe`) | Recursive search on `C:\` & `D:\` | **Not found** |
| Prisma Schema Validation | `npx prisma validate` | **Passed** |
| Prisma Client Generation | `npx prisma generate` | **Passed** (`v6.19.3`) |
| Prisma Migration Status | `npx prisma migrate status` | **Failed (`P1001`)** — `localhost:5432` unreachable |
| Backend Startup | `node src/server.js` | **Failed (exit 1)** — `Can't reach database server at localhost:5432` |
| Frontend Lint & Build | `cd frontend && npm run lint && npm run build` | **Passed** (`0` warnings/errors, built in `545ms`) |
| Backend Automated Tests | `cd backend && npm test` | **13/13 Passed** *(uses in-memory Prisma double & mock Nodemailer; not a real Postgres/SMTP connection)* |

---

## 3. Exact Manual Steps Required to Unblock

### Step 1 — Install PostgreSQL (Run PowerShell **as Administrator**)
*(Skip this step if you prefer a free cloud PostgreSQL database such as Neon.tech or Supabase.)*

Right-click **Windows PowerShell** → **Run as Administrator**, then execute:
```powershell
winget install --id PostgreSQL.PostgreSQL.17 --exact --accept-package-agreements --accept-source-agreements
```
During setup, set a password for the `postgres` superuser and keep port `5432`.

Then verify the service and port:
```powershell
Get-Service *postgres*
Get-NetTCPConnection -LocalPort 5432 -State Listen
```

### Step 2 — Create the Database
Run (adjusting the version folder if needed):
```powershell
& "C:\Program Files\PostgreSQL\17\bin\psql.exe" -U postgres -h localhost -p 5432 -c "CREATE DATABASE kaleeswaran_portfolio;"
```

### Step 3 — Enter Real Credentials in `D:\Portfolio\backend\.env`
Update these values securely in `D:\Portfolio\backend\.env`:
- `DATABASE_URL` → replace `YOUR_POSTGRES_PASSWORD` with your PostgreSQL password (or paste your cloud PostgreSQL SSL URI)
- `SMTP_USER`, `CONTACT_SENDER_EMAIL`, `CONTACT_RECEIVER_EMAIL` → your Gmail address
- `SMTP_PASS` → your 16-character Google App Password
- `JWT_SECRET` → a long random secret string
- `ADMIN_PASSWORD` → a strong admin password

### Step 4 — Apply Migrations & Start Backend
Once Steps 1–3 are complete, run (or ask me to run):
```powershell
cd D:\Portfolio\backend
npx prisma migrate status
npx prisma migrate deploy
npm run dev
```
Then verify `http://localhost:5000/api/health` and `http://localhost:5000/api/health/email`.
