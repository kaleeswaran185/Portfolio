import { Router } from 'express';
import { getCurrentAdmin, loginAdmin, logoutAdmin } from '../controllers/authController.js';
import { requireAdminAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { validateLogin } from '../middleware/validation.js';

export function createAuthRouter({ disableRateLimit = false } = {}) {
  const router = Router();
  const loginMiddlewares = disableRateLimit
    ? [...validateLogin, loginAdmin]
    : [authLimiter, ...validateLogin, loginAdmin];

  router.post('/login', ...loginMiddlewares);
  router.post('/logout', logoutAdmin);
  router.get('/me', requireAdminAuth, getCurrentAdmin);

  return router;
}
