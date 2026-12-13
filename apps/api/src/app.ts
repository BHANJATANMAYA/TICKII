import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { getEnv } from './config/env.js';
import { HttpError } from './errors/http-error.js';
import { createAuthRouter } from './routes/auth.routes.js';

export function createApp() {
  const env = getEnv();
  const app = express();

  app.use(cors({ origin: env.CORS_ORIGIN }));
  app.use(express.json());

  app.use('/api/auth', createAuthRouter());

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof ZodError) {
      const message = err.issues.map((issue) => issue.message).join('; ');
      res.status(400).json({ error: message });
      return;
    }

    if (err instanceof HttpError) {
      res.status(err.statusCode).json({ error: err.message });
      return;
    }

    res.status(500).json({ error: 'Internal server error' });
  });

  return app;
}
