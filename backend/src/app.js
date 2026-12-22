import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import { getEnvConfig } from './config/env.js';
import { createContactRouter } from './routes/contactRoutes.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createHealthRouter } from './routes/healthRoutes.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp({ mailTransport, disableRateLimit = false } = {}) {
  const app = express();
  const env = getEnvConfig();

  app.set('trust proxy', 1);

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin) return callback(null, true);
        if (env.corsOrigins.includes(origin)) return callback(null, true);
        return callback(new Error('Origin not allowed by CORS'));
      },
      credentials: true,
      methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  app.use(express.json({ limit: '16kb' }));
  app.use(cookieParser());

  app.use('/api/health', createHealthRouter({ mailTransport, disableRateLimit }));
  app.use('/api/auth', createAuthRouter({ disableRateLimit }));
  app.use('/api/contact', createContactRouter({ mailTransport, disableRateLimit }));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
