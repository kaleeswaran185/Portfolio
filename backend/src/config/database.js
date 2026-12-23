import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

let prismaClient = null;
let databaseConnected = false;

export function classifyDatabaseError(error) {
  const code = error?.code || '';
  const msg = String(error?.message || '');

  if (code === 'P1003' || /unable to open database file|SQLITE_CANTOPEN/i.test(msg)) {
    return {
      category: 'DB_NOT_FOUND',
      message: 'SQLite database file could not be opened. Run prisma migrate deploy to initialize it.',
    };
  }
  if (code === 'P1001' || code === 'P1002') {
    return {
      category: 'DB_UNREACHABLE',
      message: 'Database connection failed.',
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

  try {
    const prisma = getPrismaClient();
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    databaseConnected = true;

    logger.info('Connected to SQLite via Prisma');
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
    logger.info('Disconnected from SQLite');
  }
}
