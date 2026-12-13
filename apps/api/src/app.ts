import cors from 'cors';
import express from 'express';
import { getEnv } from './config/env.js';
import { errorHandler } from './middleware/error-handler.js';
import { createAuthRouter } from './routes/auth.routes.js';
import { createBookingsRouter } from './routes/bookings.routes.js';
import { createEventsRouter } from './routes/events.routes.js';

export function createApp() {
  const env = getEnv();
  const app = express();

  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json());

  app.use('/api/auth', createAuthRouter());
  app.use('/api/events', createEventsRouter());
  app.use('/api/bookings', createBookingsRouter());
  app.use(errorHandler);

  return app;
}
