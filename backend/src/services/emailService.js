import { getPrismaClient } from '../config/database.js';
import { classifySmtpError, createMailTransport, isSmtpConfigured } from '../config/mailer.js';
import { getEnvConfig } from '../config/env.js';
import { escapeHtml } from '../utils/escapeHtml.js';
import { logger } from '../utils/logger.js';

export function buildContactEmailPayload(contact, smtpConfig) {
  const safeName = escapeHtml(contact.name);
  const safeEmail = escapeHtml(contact.email);
  const safeSubject = escapeHtml(contact.subject || 'Portfolio Inquiry');
  const safeMessageHtml = escapeHtml(contact.message).replace(/\r?\n/g, '<br />');
  const submittedAt = new Date(contact.createdAt || Date.now()).toUTCString();

  return {
    from: `"Portfolio Contact" <${smtpConfig.senderEmail}>`,
    to: smtpConfig.receiverEmail,
    replyTo: `${contact.name.replace(/[\r\n"]/g, ' ').trim()} <${contact.email}>`,
    subject: `[Portfolio] ${contact.subject || 'New inquiry'} — from ${contact.name}`,
    text: [
      'New portfolio contact message received:',
      '',
      `Name: ${contact.name}`,
      `Email: ${contact.email}`,
      `Subject: ${contact.subject || 'Portfolio Inquiry'}`,
      `Submitted: ${submittedAt}`,
      `Record ID: ${contact.id}`,
      '',
      'Message:',
      contact.message,
    ].join('\n'),
    html: `
      <div style="font-family: 'Segoe UI', Arial, sans-serif; background:#0a0a0a; color:#f5f2ec; padding:24px; border-radius:12px; border:1px solid #3a3220; max-width:640px;">
        <p style="margin:0 0 8px; font-size:12px; letter-spacing:2px; text-transform:uppercase; color:#c9a84c;">Portfolio Contact Notification</p>
        <h2 style="margin:0 0 20px; font-size:20px; color:#f5f2ec;">${safeSubject}</h2>
        <table style="width:100%; border-collapse:collapse; margin-bottom:20px;">
          <tr>
            <td style="padding:8px 0; color:#999999; width:100px;">Name</td>
            <td style="padding:8px 0; color:#f5f2ec;">${safeName}</td>
          </tr>
          <tr>
            <td style="padding:8px 0; color:#999999;">Email</td>
            <td style="padding:8px 0;"><a href="mailto:${safeEmail}" style="color:#e2c47a;">${safeEmail}</a></td>
          </tr>
          <tr>
            <td style="padding:8px 0; color:#999999;">Submitted</td>
            <td style="padding:8px 0; color:#cccccc;">${escapeHtml(submittedAt)}</td>
          </tr>
        </table>
        <div style="background:#141414; border:1px solid #2a2415; border-radius:8px; padding:16px; line-height:1.65; color:#f5f2ec;">
          ${safeMessageHtml}
        </div>
        <p style="margin:16px 0 0; font-size:12px; color:#888888;">Reply directly to this email to respond to ${safeName}.</p>
      </div>
    `,
  };
}

function computeNextRetryDate(attempts, baseDelayMs) {
  const delayMs = baseDelayMs * 2 ** Math.max(0, attempts - 1);
  return new Date(Date.now() + delayMs);
}

export async function sendContactNotification(contact, notification, options = {}) {
  const prisma = getPrismaClient();
  const env = getEnvConfig();
  const smtpConfig = options.smtpConfig || env.smtp;
  const maxRetries = options.maxRetries ?? env.emailRetry.maxRetries;
  const baseDelayMs = options.baseDelayMs ?? env.emailRetry.intervalMs;
  const transport =
    options.transport !== undefined ? options.transport : createMailTransport(smtpConfig);

  const attempts = (notification.attempts || 0) + 1;

  if (!transport || !isSmtpConfigured(smtpConfig)) {
    const reason = 'SMTP credentials are not configured.';
    const finalStatus = attempts >= maxRetries ? 'FAILED' : 'PENDING';
    const nextRetryAt =
      finalStatus === 'PENDING' ? computeNextRetryDate(attempts, baseDelayMs) : null;

    await prisma.emailNotification.update({
      where: { id: notification.id },
      data: {
        attempts,
        status: finalStatus,
        lastError: reason,
        nextRetryAt,
      },
    });

    return { sent: false, status: finalStatus.toLowerCase(), error: reason };
  }

  try {
    const payload = buildContactEmailPayload(contact, smtpConfig);
    const info = await transport.sendMail(payload);
    const sentAt = new Date();

    await prisma.emailNotification.update({
      where: { id: notification.id },
      data: {
        attempts,
        status: 'SENT',
        messageId: info?.messageId || null,
        lastError: null,
        sentAt,
        nextRetryAt: null,
      },
    });

    logger.info('Contact notification email accepted by SMTP server', {
      contactId: contact.id,
      notificationId: notification.id,
      messageId: info?.messageId || null,
    });

    return { sent: true, status: 'sent', messageId: info?.messageId || null };
  } catch (error) {
    const safeError = classifySmtpError(error).slice(0, 300);
    const finalStatus = attempts >= maxRetries ? 'FAILED' : 'PENDING';
    const nextRetryAt =
      finalStatus === 'PENDING' ? computeNextRetryDate(attempts, baseDelayMs) : null;

    await prisma.emailNotification.update({
      where: { id: notification.id },
      data: {
        attempts,
        status: finalStatus,
        lastError: safeError,
        nextRetryAt,
      },
    });

    logger.error('Failed to send contact notification email', {
      contactId: contact.id,
      notificationId: notification.id,
      attempt: attempts,
      maxRetries,
      status: finalStatus,
      code: error?.code || 'UNKNOWN',
      reason: safeError,
    });

    return { sent: false, status: finalStatus.toLowerCase(), error: safeError };
  }
}

export async function processPendingEmailRetries(options = {}) {
  const prisma = getPrismaClient();
  const env = getEnvConfig();
  const maxRetries = options.maxRetries ?? env.emailRetry.maxRetries;
  const now = new Date();

  const dueNotifications = await prisma.emailNotification.findMany({
    where: {
      status: 'PENDING',
      attempts: { lt: maxRetries },
      OR: [{ nextRetryAt: null }, { nextRetryAt: { lte: now } }],
    },
    include: { contact: true },
    orderBy: { createdAt: 'asc' },
    take: 10,
  });

  const results = [];
  for (const notification of dueNotifications) {
    const result = await sendContactNotification(notification.contact, notification, options);
    results.push({ id: notification.id, contactId: notification.contactId, ...result });
  }
  return results;
}
