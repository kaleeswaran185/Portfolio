import { PrismaClient } from '@prisma/client';
import { logger } from '../utils/logger.js';

let prismaClient = null;
let databaseConnected = false;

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
    throw new Error('DATABASE_URL is not configured.');
  }

  const prisma = getPrismaClient();
  await prisma.$connect();
  await prisma.$queryRaw`SELECT 1`;
  databaseConnected = true;

  logger.info('Connected to PostgreSQL via Prisma');
  return prisma;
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
