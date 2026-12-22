import { Router } from 'express';
import { checkDatabaseHealth } from '../config/database.js';
import { getEnvConfig } from '../config/env.js';
import {
  createMailTransport,
  getLastSmtpVerification,
  validateSmtpConfig,
  verifyMailTransport,
} from '../config/mailer.js';
import { requireAdminAuth } from '../middleware/auth.js';
import { diagnosticLimiter } from '../middleware/rateLimiter.js';

export function createHealthRouter({ mailTransport, disableRateLimit = false } = {}) {
  const router = Router();

  router.get('/', async (_req, res) => {
    const dbStatus = await checkDatabaseHealth();
    const healthy = dbStatus === 'connected';
    const smtpValidation = validateSmtpConfig();

    res.status(healthy ? 200 : 503).json({
      success: healthy,
      service: 'portfolio-backend',
      database: dbStatus,
      smtpConfigured: smtpValidation.valid,
      uptimeSeconds: Math.floor(process.uptime()),
      timestamp: new Date().toISOString(),
    });
  });

  const emailMiddlewares = disableRateLimit ? [requireAdminAuth] : [diagnosticLimiter, requireAdminAuth];

  router.get('/email', ...emailMiddlewares, async (req, res) => {
    const env = getEnvConfig();
    const validation = validateSmtpConfig(env.smtp);
    const shouldVerifyLive = req.query.verify !== 'false';

    let verification;
    if (shouldVerifyLive) {
      const transport =
        mailTransport !== undefined
          ? mailTransport
          : validation.valid
            ? createMailTransport(env.smtp)
            : null;
      verification = await verifyMailTransport(transport, env.smtp);
    } else {
      verification = getLastSmtpVerification();
    }

    const statusCode = verification.configured && verification.verified ? 200 : 503;

    return res.status(statusCode).json({
      success: verification.configured && verification.verified,
      configured: validation.valid,
      verified: verification.verified,
      missingVariables: validation.missingVars,
      invalidVariables: validation.invalidVars,
      smtpHost: env.smtp.host || null,
      smtpPort: Number.isInteger(env.smtp.port) ? env.smtp.port : null,
      smtpSecure: env.smtp.secure,
      errorCategory: verification.errorCategory || null,
      error: verification.error || null,
      lastVerifiedAt: verification.lastVerifiedAt,
    });
  });

  return router;
}
