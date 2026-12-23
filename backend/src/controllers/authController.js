import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { getPrismaClient } from '../config/database.js';
import { getEnvConfig } from '../config/env.js';
import { AUTH_COOKIE_NAME, isValidJwtSecret } from '../middleware/auth.js';

function getCookieOptions(isProd) {
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    maxAge: 24 * 60 * 60 * 1000,
    path: '/',
  };
}

export async function loginAdmin(req, res, next) {
  try {
    const { auth, isProd } = getEnvConfig();
    if (!isValidJwtSecret(auth.jwtSecret)) {
      return res.status(503).json({
        success: false,
        message: 'Authentication service is not configured.',
      });
    }

    const prisma = getPrismaClient();
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const admin = await prisma.admin.findUnique({
      where: { email },
    });

    if (!admin) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const token = jwt.sign(
      { sub: admin.id, email: admin.email, role: 'admin' },
      auth.jwtSecret,
      { expiresIn: auth.jwtExpiresIn }
    );

    res.cookie(AUTH_COOKIE_NAME, token, getCookieOptions(isProd));

    return res.json({
      success: true,
      message: 'Authenticated successfully.',
      admin: {
        id: admin.id,
        email: admin.email,
        role: 'admin',
      },
    });
  } catch (error) {
    return next(error);
  }
}

export function logoutAdmin(req, res) {
  const { isProd } = getEnvConfig();
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/',
  });

  return res.json({
    success: true,
    message: 'Logged out successfully.',
  });
}

export function getCurrentAdmin(req, res) {
  return res.json({
    success: true,
    admin: req.admin,
  });
}
