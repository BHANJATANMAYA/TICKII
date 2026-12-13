import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { disconnectDb, prisma, resetAuthTables } from './helpers/db.js';

const TEST_JWT_SECRET =
  process.env.JWT_SECRET ?? 'test-only-jwt-secret-at-least-32-chars-long';

describe('Authentication API (/api/auth)', () => {
  const app = createApp();

  beforeEach(async () => {
    await resetAuthTables();
  });

  afterAll(async () => {
    await resetAuthTables();
    await disconnectDb();
  });

  describe('POST /api/auth/register', () => {
    it('registers a user with USER role, hashes password, and returns safe user + JWT', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Alice Tester',
        email: 'Alice@Example.com',
        password: 'StrongPassword123!',
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Alice Tester',
        email: 'alice@example.com',
        role: 'USER',
      });
      expect(res.body.user.id).toEqual(expect.any(String));
      expect(res.body.user.createdAt).toEqual(expect.any(String));
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();

      const stored = await prisma.user.findUnique({
        where: { email: 'alice@example.com' },
      });
      expect(stored).not.toBeNull();
      expect(stored!.passwordHash).not.toBe('StrongPassword123!');
      await expect(
        bcrypt.compare('StrongPassword123!', stored!.passwordHash),
      ).resolves.toBe(true);

      const decoded = jwt.verify(res.body.token, TEST_JWT_SECRET) as jwt.JwtPayload;
      expect(decoded.sub).toBe(stored!.id);
      expect(decoded.email).toBe('alice@example.com');
      expect(decoded.role).toBe('USER');
    });

    it('never assigns ADMIN role from registration payload', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Attempt Admin',
        email: 'attempt@example.com',
        password: 'StrongPassword123!',
        role: 'ADMIN',
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('USER');

      const stored = await prisma.user.findUnique({
        where: { email: 'attempt@example.com' },
      });
      expect(stored?.role).toBe('USER');

      const decoded = jwt.verify(res.body.token, TEST_JWT_SECRET) as jwt.JwtPayload;
      expect(decoded.role).toBe('USER');
    });

    it('returns 400 on invalid registration input', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });

    it('returns 409 when registering a duplicate email (case-insensitive)', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'dup@example.com',
        password: 'StrongPassword123!',
      });

      const dupRes = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUP@example.com',
        password: 'AnotherPassword123!',
      });

      expect(dupRes.status).toBe(409);
      expect(dupRes.body.error).toMatch(/already/i);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Login User',
        email: 'login@example.com',
        password: 'CorrectPassword123!',
      });
    });

    it('authenticates valid credentials and returns safe user + JWT with claims', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'LOGIN@example.com',
        password: 'CorrectPassword123!',
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Login User',
        email: 'login@example.com',
        role: 'USER',
      });
      expect(res.body.user.password).toBeUndefined();
      expect(res.body.user.passwordHash).toBeUndefined();

      const decoded = jwt.verify(res.body.token, TEST_JWT_SECRET) as jwt.JwtPayload;
      expect(decoded.sub).toBe(res.body.user.id);
      expect(decoded.email).toBe('login@example.com');
      expect(decoded.role).toBe('USER');
      expect(decoded.exp).toEqual(expect.any(Number));
    });

    it('returns 401 for wrong password', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'login@example.com',
        password: 'WrongPassword123!',
      });

      expect(res.status).toBe(401);
      expect(res.body.token).toBeUndefined();
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('returns 401 for non-existent email', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'missing@example.com',
        password: 'CorrectPassword123!',
      });

      expect(res.status).toBe(401);
      expect(res.body.token).toBeUndefined();
      expect(res.body.error).toMatch(/invalid/i);
    });

    it('returns 400 when login payload is invalid', async () => {
      const res = await request(app).post('/api/auth/login').send({
        email: 'bad-email',
        password: '',
      });

      expect(res.status).toBe(400);
      expect(res.body.error).toEqual(expect.any(String));
    });
  });
});
