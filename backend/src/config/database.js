import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

let prismaClient = null;
let databaseConnected = false;

const DB_PLACEHOLDER_PATTERNS = [/YOUR_POSTGRES_PASSWORD/i, /YOUR_PASSWORD/i];

export function isPlaceholderDatabaseUrl(databaseUrl) {
  if (!databaseUrl || typeof databaseUrl !== 'string') return false;
  return DB_PLACEHOLDER_PATTERNS.some((pattern) => pattern.test(databaseUrl));
}

export function classifyDatabaseError(error) {
  const code = error?.code || '';
  const msg = String(error?.message || '');

  if (code === 'P1000' || /password authentication failed/i.test(msg)) {
    return {
      category: 'DB_AUTH_FAILED',
      message: 'PostgreSQL authentication failed (P1000). Check username and password in DATABASE_URL.',
    };
  }
  if (code === 'P1003' || /database .* does not exist/i.test(msg)) {
    return {
      category: 'DB_NOT_FOUND',
      message: 'Target PostgreSQL database does not exist (P1003). Create kaleeswaran_portfolio before migrating.',
    };
  }
  if (code === 'P1001' || code === 'P1002' || /can't reach database server|ECONNREFUSED|ETIMEDOUT/i.test(msg)) {
    return {
      category: 'DB_UNREACHABLE',
      message: 'Cannot reach PostgreSQL server (P1001). Verify postgresql-x64-17 is running on the configured host/port.',
    };
  }
  return {
    category: 'DB_ERROR',
    message: msg ? msg.slice(0, 240) : 'Database connection error.',
  };
}

export function getPrismaClient() {
  if (!prismaClient) {
    prismaClient = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error'],
    });
  }
  return prismaClient;
}

export function setPrismaClientForTesting(client, connected = Boolean(client)) {
  prismaClient = client;
  databaseConnected = connected;
}

export async function connectDatabase(databaseUrl = process.env.DATABASE_URL) {
  if (!databaseUrl) {
    databaseConnected = false;
    throw new Error('DATABASE_URL is not configured in backend/.env.');
  }
  if (isPlaceholderDatabaseUrl(databaseUrl)) {
    databaseConnected = false;
    throw new Error('DATABASE_URL in backend/.env still contains the placeholder YOUR_POSTGRES_PASSWORD.');
  }

  try {
    const prisma = getPrismaClient();
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    databaseConnected = true;

    logger.info('Connected to PostgreSQL via Prisma');
    return prisma;
  } catch (error) {
    databaseConnected = false;
    const classified = classifyDatabaseError(error);
    const wrapped = new Error(classified.message);
    wrapped.code = error?.code || classified.category;
    wrapped.category = classified.category;
    throw wrapped;
  }
}

export async function checkDatabaseHealth() {
  if (!databaseConnected && !process.env.DATABASE_URL) {
    return 'disconnected';
  }

  try {
    const prisma = getPrismaClient();
    await prisma.$queryRaw`SELECT 1`;
    databaseConnected = true;
    return 'connected';
  } catch {
    databaseConnected = false;
    return 'disconnected';
  }
}

export function getDatabaseStatus() {
  return databaseConnected ? 'connected' : 'disconnected';
}

export async function disconnectDatabase() {
  databaseConnected = false;
  if (prismaClient) {
    await prismaClient.$disconnect();
    prismaClient = null;
    logger.info('Disconnected from PostgreSQL');
  }
}
