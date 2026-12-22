import crypto from 'node:crypto';
import nodemailer from 'nodemailer';
import { classifySmtpError, getSmtpConfig } from '../contact.js';

function timingSafeEqual(a, b) {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ success: false, message: 'Method not allowed.' });
  }

  const expectedSecret = (process.env.DIAGNOSTIC_TOKEN || process.env.JWT_SECRET || '').trim();
  if (!expectedSecret) {
    return res.status(503).json({
      success: false,
      message: 'Diagnostic authentication token is not configured.',
    });
  }

  const authHeader = String(req.headers.authorization || '');
  const bearerToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';

  if (!bearerToken || !timingSafeEqual(bearerToken, expectedSecret)) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
  }

  const smtp = getSmtpConfig();
  if (!smtp.valid) {
    return res.status(503).json({
      success: false,
      configured: false,
      verified: false,
      missingVariables: smtp.missingVars,
      invalidVariables: smtp.invalidVars,
      smtpHost: smtp.host || null,
      smtpPort: Number.isInteger(smtp.port) ? smtp.port : null,
      smtpSecure: smtp.secure,
      errorCategory: 'MISSING_CONFIG',
      error: `Missing or invalid SMTP environment variables: ${[...smtp.missingVars, ...smtp.invalidVars].join(', ')}`,
    });
  }

  try {
    const transporter = nodemailer.createTransport({
      host: smtp.host,
      port: smtp.port,
      secure: smtp.secure,
      requireTLS: !smtp.secure,
      auth: { user: smtp.user, pass: smtp.pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
      tls: { minVersion: 'TLSv1.2', rejectUnauthorized: true },
    });

    await transporter.verify();
    return res.status(200).json({
      success: true,
      configured: true,
      verified: true,
      missingVariables: [],
      invalidVariables: [],
      smtpHost: smtp.host,
      smtpPort: smtp.port,
      smtpSecure: smtp.secure,
      errorCategory: null,
      error: null,
      lastVerifiedAt: new Date().toISOString(),
    });
  } catch (err) {
    const classified = classifySmtpError(err);
    return res.status(503).json({
      success: false,
      configured: true,
      verified: false,
      missingVariables: [],
      invalidVariables: [],
      smtpHost: smtp.host,
      smtpPort: smtp.port,
      smtpSecure: smtp.secure,
      errorCategory: classified.category,
      error: classified.message,
      lastVerifiedAt: new Date().toISOString(),
    });
  }
}
