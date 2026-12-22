import bcrypt from 'bcryptjs';
import { getPrismaClient } from '../config/database.js';
import { logger } from '../utils/logger.js';

export async function ensureInitialAdmin({ adminEmail, adminPassword }) {
  if (!adminEmail || !adminPassword) {
    logger.warn(
      'Initial admin credentials are not configured; admin login is disabled until ADMIN_EMAIL and ADMIN_PASSWORD are set.'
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
