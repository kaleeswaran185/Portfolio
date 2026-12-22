import { Router } from 'express';
import { checkDatabaseHealth } from '../config/database.js';
import { isSmtpConfigured } from '../config/mailer.js';

export function createHealthRouter() {
  const router = Router();

  router.get('/', async (_req, res) => {
    const dbStatus = await checkDatabaseHealth();
    const healthy = dbStatus === 'connected';

    res.status(healthy ? 200 : 503).json({
      success: healthy,
      service: 'portfolio-backend',
      database: dbStatus,
      smtpConfigured: isSmtpConfigured(),
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  return router;
}
