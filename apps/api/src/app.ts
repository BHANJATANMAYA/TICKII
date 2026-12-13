import cors from 'cors';
import express from 'express';
import { getEnv } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createBookingsRouter } from './routes/bookings.routes.js';
import { createEventsRouter } from './routes/events.routes.js';

function parseCorsOrigins(rawOrigin: string): string | string[] {
  const origins = rawOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  if (origins.length <= 1) {
    return origins[0] ?? 'http://localhost:5173';
  }
  return origins;
}

export function createApp() {
  const env = getEnv();
  const app = express();

  app.use(cors({ origin: parseCorsOrigins(env.CORS_ORIGIN) }));
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter());
  app.use('/api/events', createEventsRouter());
  app.use('/api/bookings', createBookingsRouter());
  app.use(errorHandler);

  return app;
}
