import nodemailer from 'nodemailer';
import { getEnvConfig } from './env.js';
import { logger } from '../utils/logger.js';

const REQUIRED_SMTP_VARS = [
  { key: 'host', envName: 'SMTP_HOST' },
  { key: 'port', envName: 'SMTP_PORT' },
  { key: 'user', envName: 'SMTP_USER' },
  { key: 'pass', envName: 'SMTP_PASS' },
  { key: 'senderEmail', envName: 'CONTACT_SENDER_EMAIL' },
  { key: 'receiverEmail', envName: 'CONTACT_RECEIVER_EMAIL' },
];

const PLACEHOLDER_SMTP_VALUES = new Set([
  'your-gmail-address@gmail.com',
  'your-google-app-password',
  'your-16-char-gmail-app-password',
]);

let lastVerificationState = {
  configured: false,
  verified: false,
  missingVariables: [],
  invalidVariables: [],
  errorCategory: 'MISSING_CONFIG',
  error: 'SMTP has not been verified yet.',
  lastVerifiedAt: null,
};

function isPlaceholderValue(value) {
  if (typeof value !== 'string') return false;
  return PLACEHOLDER_SMTP_VALUES.has(value.trim().toLowerCase());
}

export function normalizeSmtpPassword(host, pass) {
  if (typeof pass !== 'string') return '';
  const trimmed = pass.trim();
  // Google displays 16-character App Passwords grouped with spaces (xxxx xxxx xxxx xxxx)
  if (typeof host === 'string' && host.toLowerCase().includes('gmail.com')) {
    const compact = trimmed.replace(/\s+/g, '');
    if (compact.length === 16 && /^[a-zA-Z0-9]+$/.test(compact)) {
      return compact;
    }
  }
  return trimmed;
}

export function validateSmtpConfig(smtpConfig = getEnvConfig().smtp) {
  const missingVars = [];
  const invalidVars = [];

  for (const { key, envName } of REQUIRED_SMTP_VARS) {
    if (key === 'port') {
      const hasRawPort =
        smtpConfig.rawPort !== undefined ? smtpConfig.rawPort !== '' : Boolean(smtpConfig.port);
      if (!hasRawPort) {
        missingVars.push(envName);
      } else if (!Number.isInteger(smtpConfig.port) || smtpConfig.port <= 0 || smtpConfig.port > 65535) {
        invalidVars.push(envName);
      }
      continue;
    }

    const value = smtpConfig[key];
    if (typeof value !== 'string' || value.trim().length === 0) {
      missingVars.push(envName);
    } else if (isPlaceholderValue(value)) {
      invalidVars.push(envName);
    }
  }

  return {
    valid: missingVars.length === 0 && invalidVars.length === 0,
    missingVars,
    invalidVars,
  };
}

export function isSmtpConfigured(smtpConfig = getEnvConfig().smtp) {
  return validateSmtpConfig(smtpConfig).valid;
}

export function formatSmtpConfigError(validation) {
  const parts = [];
  if (validation.missingVars.length > 0) {
    parts.push(`Missing required SMTP environment variable(s): ${validation.missingVars.join(', ')}`);
  }
  if (validation.invalidVars.length > 0) {
    parts.push(`Placeholder or invalid SMTP environment variable(s): ${validation.invalidVars.join(', ')}`);
  }
  return parts.join('. ') || 'SMTP configuration is incomplete.';
}

export function createMailTransport(smtpConfig = getEnvConfig().smtp) {
  const validation = validateSmtpConfig(smtpConfig);
  if (!validation.valid) {
    return null;
  }

  const normalizedPass = normalizeSmtpPassword(smtpConfig.host, smtpConfig.pass);

  return nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: Boolean(smtpConfig.secure),
    requireTLS: !smtpConfig.secure,
    auth: {
      user: smtpConfig.user,
      pass: normalizedPass,
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000,
    tls: {
      minVersion: 'TLSv1.2',
      rejectUnauthorized: true,
    },
  });
}

export function classifySmtpError(error) {
  const code = error?.code || '';
  const responseCode = error?.responseCode;
  const message = String(error?.message || '');

  if (code === 'EAUTH' || responseCode === 535 || responseCode === 534) {
    return {
      category: 'AUTH_FAILED',
      message: 'SMTP authentication failed. Verify SMTP_USER and Gmail App Password.',
    };
  }
  if (
    code === 'EENVELOPE' ||
    responseCode === 550 ||
    responseCode === 551 ||
    responseCode === 553 ||
    /recipient|mailbox unavailable|user unknown/i.test(message)
  ) {
    return {
      category: 'INVALID_RECIPIENT',
      message: 'SMTP rejected the recipient or sender email address.',
    };
  }
  if (code === 'ETIMEDOUT' || code === 'ESOCKET') {
    return {
      category: 'TIMEOUT',
      message: 'SMTP connection timed out.',
    };
  }
  if (/tls|ssl|certificate/i.test(message) || code === 'ERR_TLS_CERT_ALTNAME_INVALID') {
    return {
      category: 'TLS_ERROR',
      message: 'SMTP TLS handshake failed.',
    };
  }
  if (code === 'ECONNECTION' || code === 'ECONNREFUSED' || code === 'ENOTFOUND') {
    return {
      category: 'CONNECTION_FAILED',
      message: 'Unable to reach SMTP server.',
    };
  }

  return {
    category: 'SMTP_ERROR',
    message: message ? message.slice(0, 200) : 'Email transport error.',
  };
}

export function getLastSmtpVerification() {
  return { ...lastVerificationState };
}

export async function verifyMailTransport(transport, smtpConfig = getEnvConfig().smtp) {
  const validation = validateSmtpConfig(smtpConfig);
  const now = new Date().toISOString();

  if (!validation.valid || !transport) {
    const reason = formatSmtpConfigError(validation);
    logger.warn('SMTP configuration is incomplete; email delivery will be pending until configured', {
      missingVariables: validation.missingVars,
      invalidVariables: validation.invalidVars,
    });

    lastVerificationState = {
      configured: false,
      verified: false,
      missingVariables: validation.missingVars,
      invalidVariables: validation.invalidVars,
      errorCategory: 'MISSING_CONFIG',
      error: reason,
      lastVerifiedAt: now,
    };
    return { ...lastVerificationState };
  }

  try {
    await transport.verify();
    logger.info('SMTP transport verified successfully', {
      host: smtpConfig.host,
      port: smtpConfig.port,
      secure: smtpConfig.secure,
    });

    lastVerificationState = {
      configured: true,
      verified: true,
      missingVariables: [],
      invalidVariables: [],
      errorCategory: null,
      error: null,
      lastVerifiedAt: now,
    };
    return { ...lastVerificationState };
  } catch (error) {
    const classified = classifySmtpError(error);
    logger.warn('SMTP transport verification failed', {
      host: smtpConfig.host,
      port: smtpConfig.port,
      code: error?.code || 'UNKNOWN',
      errorCategory: classified.category,
      reason: classified.message,
    });

    lastVerificationState = {
      configured: true,
      verified: false,
      missingVariables: [],
      invalidVariables: [],
      errorCategory: classified.category,
      error: classified.message,
      lastVerifiedAt: now,
    };
    return { ...lastVerificationState };
  }
}
