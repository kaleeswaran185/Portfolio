import bcrypt from 'bcryptjs';
import { getPrismaClient } from '../config/database.js';
import { logger } from '../utils/logger.js';

const PLACEHOLDER_PASSWORDS = new Set(['replace-with-a-strong-admin-password']);

export function isPlaceholderAdminPassword(password) {
  return typeof password === 'string' && PLACEHOLDER_PASSWORDS.has(password.trim());
}

export async function ensureInitialAdmin({ adminEmail, adminPassword }) {
  if (!adminEmail || !adminPassword || isPlaceholderAdminPassword(adminPassword)) {
    logger.warn(
      'Initial admin credentials are missing or still use template placeholders; admin login is disabled until ADMIN_EMAIL and ADMIN_PASSWORD are configured.'
    );
    return null;
  }

  const prisma = getPrismaClient();
  const normalizedEmail = adminEmail.trim().toLowerCase();

  const existing = await prisma.admin.findUnique({
    where: { email: normalizedEmail },
  });
  if (existing) {
    return existing;
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12);
  const admin = await prisma.admin.create({
    data: {
      email: normalizedEmail,
      passwordHash,
    },
  });

  logger.info('Initialized default admin account', { email: normalizedEmail });
  return admin;
}
