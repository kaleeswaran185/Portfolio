import { getEnvConfig } from './config/env.js';
import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/database.js';
import { createMailTransport, verifyMailTransport } from './config/mailer.js';
import { ensureInitialAdmin } from './services/adminService.js';
import { processPendingEmailRetries } from './services/emailService.js';
import { logger } from './utils/logger.js';

async function startServer() {
  const env = getEnvConfig();

  await connectDatabase(env.databaseUrl);
  await ensureInitialAdmin(env.auth);

  const mailTransport = createMailTransport(env.smtp);
  await verifyMailTransport(mailTransport, env.smtp);

  const app = createApp({ mailTransport });
  const server = app.listen(env.port, () => {
    logger.info('Portfolio backend server listening', {
      port: env.port,
      env: env.nodeEnv,
      corsOrigins: env.corsOrigins,
    });
  });

  const retryTimer = setInterval(() => {
    processPendingEmailRetries({ transport: mailTransport }).catch((err) => {
      logger.error('Pending email retry sweep failed', { error: err?.message });
    });
  }, env.emailRetry.intervalMs);
  retryTimer.unref();

  const shutdown = async (signal) => {
    logger.info('Shutting down gracefully', { signal });
    clearInterval(retryTimer);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  logger.error('Failed to start portfolio backend', {
    code: err?.code || err?.category || 'STARTUP_ERROR',
    error: err?.message || 'Unknown startup error',
  });
  process.exit(1);
});
