import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const envPath = path.resolve(__dirname, '../../.env');

dotenv.config({ path: envPath });

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (normalized === 'true') return true;
  if (normalized === 'false') return false;
  return fallback;
};

const parsePort = (value, fallback) => {
  if (value === undefined || value === null || String(value).trim() === '') {
    return fallback;
  }
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 65535 ? parsed : NaN;
};

const parsePositiveInt = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export function getEnvConfig() {
  const nodeEnv = (process.env.NODE_ENV || 'development').trim();
  const corsOriginsRaw =
    process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:4173';

  const smtpPort = parsePort(process.env.SMTP_PORT, 587);
  const smtpSecure = parseBoolean(
    process.env.SMTP_SECURE,
    smtpPort === 465
  );

  return {
    nodeEnv,
    isProd: nodeEnv === 'production',
    port: parsePositiveInt(process.env.PORT, 5000),
    corsOrigins: corsOriginsRaw
      .split(',')
      .map((origin) => origin.trim().replace(/\/+$/, ''))
      .filter(Boolean),
    databaseUrl: (process.env.DATABASE_URL || '').trim(),
    smtp: {
      host: (process.env.SMTP_HOST || '').trim(),
      rawPort: (process.env.SMTP_PORT || '').trim(),
      port: smtpPort,
      secure: smtpSecure,
      user: (process.env.SMTP_USER || '').trim(),
      pass: (process.env.SMTP_PASS || '').trim(),
      senderEmail: (process.env.CONTACT_SENDER_EMAIL || '').trim(),
      receiverEmail: (process.env.CONTACT_RECEIVER_EMAIL || '').trim(),
    },
    emailRetry: {
      maxRetries: parsePositiveInt(process.env.EMAIL_MAX_RETRIES, 3),
      intervalMs: parsePositiveInt(process.env.EMAIL_RETRY_INTERVAL_MS, 30000),
    },
    auth: {
      jwtSecret: (process.env.JWT_SECRET || '').trim(),
      jwtExpiresIn: (process.env.JWT_EXPIRES_IN || '1d').trim(),
      adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
      adminPassword: process.env.ADMIN_PASSWORD || '',
    },
  };
}
