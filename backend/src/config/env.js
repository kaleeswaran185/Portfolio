import dotenv from 'dotenv';

dotenv.config();

const parseBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  return String(value).trim().toLowerCase() === 'true';
};

const parseNumber = (value, fallback) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
};

export function getEnvConfig() {
  const nodeEnv = process.env.NODE_ENV || 'development';
  const corsOriginsRaw =
    process.env.CORS_ORIGINS || 'http://localhost:5173,http://localhost:4173';

  return {
    nodeEnv,
    isProd: nodeEnv === 'production',
    port: parseNumber(process.env.PORT, 5000),
    corsOrigins: corsOriginsRaw
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    databaseUrl: process.env.DATABASE_URL || '',
    smtp: {
      host: process.env.SMTP_HOST || '',
      port: parseNumber(process.env.SMTP_PORT, 465),
      secure: parseBoolean(process.env.SMTP_SECURE, true),
      user: process.env.SMTP_USER || '',
      pass: process.env.SMTP_PASS || '',
      senderEmail: process.env.CONTACT_SENDER_EMAIL || process.env.SMTP_USER || '',
      receiverEmail: process.env.CONTACT_RECEIVER_EMAIL || '',
    },
    emailRetry: {
      maxRetries: parseNumber(process.env.EMAIL_MAX_RETRIES, 3),
      intervalMs: parseNumber(process.env.EMAIL_RETRY_INTERVAL_MS, 30000),
    },
    auth: {
      jwtSecret: process.env.JWT_SECRET || '',
      jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
      adminEmail: (process.env.ADMIN_EMAIL || '').trim().toLowerCase(),
      adminPassword: process.env.ADMIN_PASSWORD || '',
    },
  };
}
