import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import pg from 'pg';

const { Pool } = pg;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RATE_WINDOW_MS = 15 * 60 * 1000;
const RATE_MAX_REQUESTS = 8;
const ipHits = new Map();

let pgPool = null;

function getPgPool() {
  if (!process.env.DATABASE_URL) return null;
  if (!pgPool) {
    pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: process.env.DATABASE_URL.includes('localhost')
        ? false
        : { rejectUnauthorized: false },
      max: 3,
      connectionTimeoutMillis: 8000,
    });
  }
  return pgPool;
}

function escapeHtml(value) {
  if (value === undefined || value === null) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isRateLimited(ip) {
  const now = Date.now();
  const key = ip || 'unknown';
  const hits = (ipHits.get(key) || []).filter((ts) => now - ts < RATE_WINDOW_MS);
  if (hits.length >= RATE_MAX_REQUESTS) {
    ipHits.set(key, hits);
    return true;
  }
  hits.push(now);
  ipHits.set(key, hits);
  return false;
}

export function getSmtpConfig() {
  const host = (process.env.SMTP_HOST || '').trim();
  const rawPort = (process.env.SMTP_PORT || '').trim();
  const port = rawPort ? Number(rawPort) : NaN;
  const secureRaw = (process.env.SMTP_SECURE || '').trim().toLowerCase();
  const secure = secureRaw === 'true' ? true : secureRaw === 'false' ? false : port === 465;
  const user = (process.env.SMTP_USER || '').trim();
  const pass = (process.env.SMTP_PASS || '').trim();
  const senderEmail = (process.env.CONTACT_SENDER_EMAIL || '').trim();
  const receiverEmail = (process.env.CONTACT_RECEIVER_EMAIL || '').trim();

  const missingVars = [];
  const invalidVars = [];

  if (!host) missingVars.push('SMTP_HOST');
  if (!rawPort) missingVars.push('SMTP_PORT');
  else if (!Number.isInteger(port) || port <= 0 || port > 65535) invalidVars.push('SMTP_PORT');
  if (!user) missingVars.push('SMTP_USER');
  if (!pass) missingVars.push('SMTP_PASS');
  if (!senderEmail) missingVars.push('CONTACT_SENDER_EMAIL');
  if (!receiverEmail) missingVars.push('CONTACT_RECEIVER_EMAIL');

  return {
    host,
    port,
    secure,
    user,
    pass,
    senderEmail,
    receiverEmail,
    valid: missingVars.length === 0 && invalidVars.length === 0,
    missingVars,
    invalidVars,
  };
}

export function classifySmtpError(error) {
  const code = error?.code || '';
  const responseCode = error?.responseCode;
  const msg = String(error?.message || '');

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
    /recipient|mailbox unavailable|user unknown/i.test(msg)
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
  if (/tls|ssl|certificate/i.test(msg) || code === 'ERR_TLS_CERT_ALTNAME_INVALID') {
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
    message: 'Email delivery failed on the mail server.',
  };
}

async function persistContactIfConfigured({
  name,
  email,
  subject,
  message,
  messageHash,
  ipAddress,
  userAgent,
}) {
  const pool = getPgPool();
  if (!pool) return { dbEnabled: false, contactId: null, notificationId: null, duplicate: false };

  const dupRes = await pool.query(
    `SELECT id FROM contacts
     WHERE message_hash = $1 AND created_at >= NOW() - INTERVAL '5 minutes'
     LIMIT 1`,
    [messageHash]
  );
  if (dupRes.rows.length > 0) {
    return { dbEnabled: true, duplicate: true, contactId: null, notificationId: null };
  }

  const contactId = crypto.randomUUID();
  const notificationId = crypto.randomUUID();

  await pool.query(
    `INSERT INTO contacts (id, name, email, subject, message, message_hash, status, ip_address, user_agent, created_at, updated_at)
     VALUES ($1, $2, $3, $4, $5, $6, 'NEW', $7, $8, NOW(), NOW())`,
    [contactId, name, email, subject, message, messageHash, ipAddress, userAgent]
  );

  await pool.query(
    `INSERT INTO email_notifications (id, contact_id, status, attempts, created_at, updated_at)
     VALUES ($1, $2, 'PENDING', 0, NOW(), NOW())`,
    [notificationId, contactId]
  );

  return { dbEnabled: true, duplicate: false, contactId, notificationId };
}

async function updateNotificationStatus(notificationId, { status, messageId = null, lastError = null }) {
  const pool = getPgPool();
  if (!pool || !notificationId) return;

  await pool.query(
    `UPDATE email_notifications
     SET status = $2,
         attempts = attempts + 1,
         message_id = $3,
         last_error = $4,
         sent_at = CASE WHEN $2 = 'SENT' THEN NOW() ELSE sent_at END,
         updated_at = NOW()
     WHERE id = $1`,
    [notificationId, status, messageId, lastError]
  );
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({
      success: false,
      deliveryStatus: 'failed',
      message: 'Method not allowed.',
    });
  }

  const clientIp = String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '')
    .split(',')[0]
    .trim()
    .slice(0, 64);

  if (isRateLimited(clientIp)) {
    return res.status(429).json({
      success: false,
      deliveryStatus: 'failed',
      message: 'Too many messages sent. Please try again in 15 minutes.',
    });
  }

  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};

  if (typeof body.website === 'string' && body.website.trim().length > 0) {
    return res.status(400).json({
      success: false,
      deliveryStatus: 'failed',
      message: 'Submission rejected.',
    });
  }

  const name = String(body.name || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const subject = String(body.subject || '').trim() || 'Portfolio Inquiry';
  const message = String(body.message || '').trim();

  if (name.length < 2 || name.length > 100) {
    return res.status(400).json({
      success: false,
      deliveryStatus: 'failed',
      message: 'Name must be between 2 and 100 characters.',
    });
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 160) {
    return res.status(400).json({
      success: false,
      deliveryStatus: 'failed',
      message: 'Please enter a valid email address.',
    });
  }
  if (subject.length > 150) {
    return res.status(400).json({
      success: false,
      deliveryStatus: 'failed',
      message: 'Subject must be 150 characters or fewer.',
    });
  }
  if (message.length < 10 || message.length > 3000) {
    return res.status(400).json({
      success: false,
      deliveryStatus: 'failed',
      message: 'Message must be between 10 and 3000 characters.',
    });
  }

  const smtp = getSmtpConfig();

  const messageHash = crypto
    .createHash('sha256')
    .update(`${email}|${subject.toLowerCase()}|${message}`)
    .digest('hex');

  let dbRecord = { dbEnabled: false, duplicate: false, contactId: null, notificationId: null };
  try {
    dbRecord = await persistContactIfConfigured({
      name,
      email,
      subject,
      message,
      messageHash,
      ipAddress: clientIp || null,
      userAgent: String(req.headers['user-agent'] || '').slice(0, 300) || null,
    });
  } catch (dbErr) {
    console.error('Database write failed in /api/contact:', dbErr?.message);
    if (!smtp.valid) {
      return res.status(503).json({
        success: false,
        deliveryStatus: 'failed',
        message: 'Contact service is temporarily unavailable.',
      });
    }
  }

  if (dbRecord.duplicate) {
    return res.status(409).json({
      success: false,
      deliveryStatus: 'failed',
      message: 'Duplicate submission detected. Please wait a few minutes before sending the same message again.',
    });
  }

  if (!smtp.valid) {
    console.warn('Incomplete SMTP configuration on /api/contact', {
      missingVariables: smtp.missingVars,
      invalidVariables: smtp.invalidVars,
    });

    if (dbRecord.dbEnabled) {
      await updateNotificationStatus(dbRecord.notificationId, {
        status: 'PENDING',
        lastError: `Missing SMTP variable(s): ${smtp.missingVars.join(', ')}`.slice(0, 300),
      }).catch(() => {});
      return res.status(202).json({
        success: true,
        deliveryStatus: 'pending',
        message: 'Your message was saved, but email notification is pending SMTP configuration.',
      });
    }

    return res.status(503).json({
      success: false,
      deliveryStatus: 'failed',
      message: 'Email service is not configured yet. Please configure SMTP environment variables on the server.',
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      requireTLS: !smtp.secure,
      auth: {
        user: smtp.user,
        pass: smtp.pass,
      },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    });

    const safeName = escapeHtml(name);
    const safeEmail = escapeHtml(email);
    const safeSubject = escapeHtml(subject);
    const safeMessageHtml = escapeHtml(message).replace(/\r?\n/g, '<br />');
    const submittedAt = new Date().toUTCString();

    const info = await transporter.sendMail({
      from: `"Portfolio Contact" <${smtp.senderEmail}>`,
      to: smtp.receiverEmail,
      replyTo: `${name.replace(/[\r\n"]/g, ' ').trim()} <${email}>`,
      subject: `[Portfolio] ${subject} — from ${name}`,
      text: `Name: ${name}\nEmail: ${email}\nSubject: ${subject}\nSubmitted: ${submittedAt}\n\n${message}`,
      html: `
        <div style="font-family:'Segoe UI',Arial,sans-serif;background:#0a0a0a;color:#f5f2ec;padding:24px;border-radius:12px;border:1px solid #3a3220;max-width:640px;">
          <p style="margin:0 0 8px;font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#c9a84c;">Portfolio Contact Notification</p>
          <h2 style="margin:0 0 20px;font-size:20px;color:#f5f2ec;">${safeSubject}</h2>
          <p style="margin:4px 0;"><strong>Name:</strong> ${safeName}</p>
          <p style="margin:4px 0;"><strong>Email:</strong> <a href="mailto:${safeEmail}" style="color:#e2c47a;">${safeEmail}</a></p>
          <p style="margin:4px 0 16px;"><strong>Submitted:</strong> ${escapeHtml(submittedAt)}</p>
          <div style="background:#141414;border:1px solid #2a2415;border-radius:8px;padding:16px;line-height:1.65;color:#f5f2ec;">${safeMessageHtml}</div>
        </div>
      `,
    });

    if (dbRecord.dbEnabled) {
      await updateNotificationStatus(dbRecord.notificationId, {
        status: 'SENT',
        messageId: info?.messageId || null,
      }).catch(() => {});
    }

    return res.status(201).json({
      success: true,
      deliveryStatus: 'sent',
      message: 'Your message has been received and email notification was sent successfully.',
    });
  } catch (smtpErr) {
    const classified = classifySmtpError(smtpErr);
    console.error('SMTP delivery failed in /api/contact:', {
      code: smtpErr?.code || 'ERROR',
      category: classified.category,
      reason: classified.message,
    });

    if (dbRecord.dbEnabled) {
      await updateNotificationStatus(dbRecord.notificationId, {
        status: 'PENDING',
        lastError: classified.message.slice(0, 300),
      }).catch(() => {});
      return res.status(202).json({
        success: true,
        deliveryStatus: 'pending',
        message: 'Your message was saved, but email notification is currently pending.',
      });
    }

    return res.status(502).json({
      success: false,
      deliveryStatus: 'failed',
      message: classified.message,
    });
  }
}
