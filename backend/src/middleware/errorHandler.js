import { logger } from '../utils/logger.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  if (err?.message === 'Origin not allowed by CORS') {
    return res.status(403).json({
      success: false,
      message: 'Origin not allowed.',
    });
  }

  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({
      success: false,
      message: 'Malformed JSON request body.',
    });
  }

  if (err?.code === 'P2025') {
    return res.status(404).json({
      success: false,
      message: 'Requested record was not found.',
    });
  }

  if (
    err?.name === 'PrismaClientInitializationError' ||
    err?.code === 'P1001' ||
    err?.code === 'P1002'
  ) {
    logger.error('Database connection error', {
      method: req.method,
      path: req.originalUrl,
      code: err?.code || 'DB_INIT_ERROR',
    });
    return res.status(503).json({
      success: false,
      deliveryStatus: 'failed',
      message: 'Database service is temporarily unavailable.',
    });
  }

  logger.error('Unhandled backend error', {
    method: req.method,
    path: req.originalUrl,
    error: err?.message || 'Unknown error',
  });

  const statusCode = err?.statusCode || 500;
  return res.status(statusCode).json({
    success: false,
    message: statusCode >= 500 ? 'Internal server error.' : err.message,
  });
}
