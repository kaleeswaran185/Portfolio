import { Router } from 'express';
import { createContactController } from '../controllers/contactController.js';
import { requireAdminAuth } from '../middleware/auth.js';
import { contactLimiter } from '../middleware/rateLimiter.js';
import {
  validateContactIdParam,
  validateContactListQuery,
  validateContactStatusUpdate,
  validateContactSubmission,
} from '../middleware/validation.js';

export function createContactRouter({ mailTransport, disableRateLimit = false } = {}) {
  const router = Router();
  const controller = createContactController({ mailTransport });
  const submitMiddlewares = disableRateLimit
    ? [...validateContactSubmission, controller.submitContact]
    : [contactLimiter, ...validateContactSubmission, controller.submitContact];

  router.post('/', ...submitMiddlewares);

  router.get('/', requireAdminAuth, ...validateContactListQuery, controller.listContacts);
  router.get('/:id', requireAdminAuth, ...validateContactIdParam, controller.getContactById);
  router.patch('/:id', requireAdminAuth, ...validateContactStatusUpdate, controller.updateContactStatus);
  router.delete('/:id', requireAdminAuth, ...validateContactIdParam, controller.deleteContact);

  return router;
}
