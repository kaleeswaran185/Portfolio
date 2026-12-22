import nodemailer from 'nodemailer';
import { getEnvConfig } from './env.js';
import { logger } from '../utils/logger.js';

export function isSmtpConfigured(smtpConfig = getEnvConfig().smtp) {
  return Boolean(
    smtpConfig.host &&
      smtpConfig.port &&
      smtpConfig.user &&
      smtpConfig.pass &&
      smtpConfig.senderEmail &&
      smtpConfig.receiverEmail
  );
}

export function createMailTransport(smtpConfig = getEnvConfig().smtp) {
  if (!isSmtpConfigured(smtpConfig)) {
    return null;
  }

  return nodemailer.createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    auth: {
      user: smtpConfig.user,
      pass: smtpConfig.pass,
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

  if (code === 'EAUTH' || responseCode === 535 || responseCode === 534) {
    return 'SMTP authentication failed. Verify SMTP_USER and App Password.';
  }
  if (code === 'ETIMEDOUT' || code === 'ESOCKET') {
    return 'SMTP connection timed out.';
  }
  if (code === 'ECONNECTION' || code === 'ECONNREFUSED' || code === 'ENOTFOUND') {
    return 'Unable to reach SMTP server.';
  }
  return error?.message ? String(error.message).slice(0, 200) : 'Email transport error.';
}

export async function verifyMailTransport(transport) {
  if (!transport) {
    return { configured: false, verified: false, error: 'SMTP is not configured.' };
  }

  try {
    await transport.verify();
    logger.info('SMTP transport verified successfully');
    return { configured: true, verified: true, error: null };
  } catch (error) {
    const safeError = classifySmtpError(error);
    logger.warn('SMTP transport verification failed', {
      code: error?.code || 'UNKNOWN',
      reason: safeError,
    });
    return { configured: true, verified: false, error: safeError };
  }
}
