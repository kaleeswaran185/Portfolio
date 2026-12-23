import jwt from 'jsonwebtoken';
import { getEnvConfig } from '../config/env.js';

export const AUTH_COOKIE_NAME = 'portfolio_admin_token';

export function isValidJwtSecret(secret) {
  return (
    typeof secret === 'string' &&
    secret.trim().length >= 16 &&
    secret.trim() !== 'replace-with-a-long-random-64-char-secret'
  );
}

export function requireAdminAuth(req, res, next) {
  const { auth } = getEnvConfig();
  if (!isValidJwtSecret(auth.jwtSecret)) {
    return res.status(503).json({
      success: false,
      message: 'Authentication service is not configured.',
    });
  }

  const bearerHeader = req.headers.authorization;
  const bearerToken =
    bearerHeader && bearerHeader.startsWith('Bearer ')
      ? bearerHeader.slice(7).trim()
      : null;
  const token = req.cookies?.[AUTH_COOKIE_NAME] || bearerToken;

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Authentication required.',
    });
  }

  try {
    const payload = jwt.verify(token, auth.jwtSecret);
    if (payload?.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Admin privileges required.',
      });
    }
    req.admin = { id: payload.sub, email: payload.email, role: payload.role };
    return next();
  } catch {
    return res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
}
