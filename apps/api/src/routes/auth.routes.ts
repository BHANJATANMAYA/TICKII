import { Router } from 'express';
import { z } from 'zod';
import { loginUser, registerUser } from '../services/auth.service.js';

const registerSchema = z.object({
  name: z.string().trim().min(1, 'Name is required').max(120, 'Name is too long'),
  email: z.string().trim().email('Valid email is required'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters long')
    .max(128, 'Password is too long'),
});

const loginSchema = z.object({
  email: z.string().trim().email('Valid email is required'),
  password: z.string().min(1, 'Password is required'),
});

export function createAuthRouter(): Router {
  const router = Router();

  router.post('/register', async (req, res, next) => {
    try {
      const payload = registerSchema.parse(req.body);
      const result = await registerUser(payload);
      res.status(201).json(result);
    } catch (err) {
      next(err);
    }
  });

  router.post('/login', async (req, res, next) => {
    try {
      const payload = loginSchema.parse(req.body);
      const result = await loginUser(payload);
      res.status(200).json(result);
    } catch (err) {
      next(err);
    }
  });

  return router;
}
