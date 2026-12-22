import { body, param, query, validationResult } from 'express-validator';
import { CONTACT_STATUSES, normalizeContactStatus } from '../constants/contactStatus.js';

export function handleValidationErrors(req, res, next) {
  const result = validationResult(req);
  if (result.isEmpty()) {
    return next();
  }

  const errors = result.array().map((err) => ({
    field: err.path,
    message: err.msg,
  }));

  return res.status(400).json({
    success: false,
    deliveryStatus: 'failed',
    message: errors[0]?.message || 'Validation failed.',
    errors,
  });
}

export const validateContactSubmission = [
  body('website')
    .optional({ values: 'falsy' })
    .custom((value) => {
      if (typeof value === 'string' && value.trim().length > 0) {
        throw new Error('Submission rejected.');
      }
      return true;
    }),
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required.')
    .isLength({ min: 2, max: 100 })
    .withMessage('Name must be between 2 and 100 characters.'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email address is required.')
    .isEmail()
    .withMessage('Please enter a valid email address.')
    .isLength({ max: 160 })
    .withMessage('Email address is too long.')
    .normalizeEmail(),
  body('subject')
    .optional({ values: 'falsy' })
    .trim()
    .isLength({ max: 150 })
    .withMessage('Subject must be 150 characters or fewer.'),
  body('message')
    .trim()
    .notEmpty()
    .withMessage('Message is required.')
    .isLength({ min: 10, max: 3000 })
    .withMessage('Message must be between 10 and 3000 characters.'),
  handleValidationErrors,
];

export const validateContactIdParam = [
  param('id').isUUID().withMessage('Invalid contact message ID.'),
  handleValidationErrors,
];

export const validateContactStatusUpdate = [
  param('id').isUUID().withMessage('Invalid contact message ID.'),
  body('status')
    .customSanitizer((value) => normalizeContactStatus(value) || value)
    .isIn(CONTACT_STATUSES)
    .withMessage(`Status must be one of: ${CONTACT_STATUSES.join(', ')}.`),
  handleValidationErrors,
];

export const validateContactListQuery = [
  query('status')
    .optional()
    .customSanitizer((value) => normalizeContactStatus(value) || value)
    .isIn(CONTACT_STATUSES)
    .withMessage(`Status filter must be one of: ${CONTACT_STATUSES.join(', ')}.`),
  query('page')
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage('Page must be a positive integer.'),
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('Limit must be between 1 and 100.'),
  handleValidationErrors,
];

export const validateLogin = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required.')
    .isEmail()
    .withMessage('Valid email is required.')
    .normalizeEmail(),
  body('password')
    .isString()
    .notEmpty()
    .withMessage('Password is required.')
    .isLength({ min: 8, max: 128 })
    .withMessage('Invalid credentials.'),
  handleValidationErrors,
];
