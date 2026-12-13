import { describe, expect, it } from 'vitest';
import { parseEnv } from '../src/config/env.js';

describe('Environment configuration', () => {
  it('parses valid required environment variables', () => {
    const env = parseEnv({
      NODE_ENV: 'test',
      PORT: '4000',
      DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/event_booking?schema=test',
      JWT_SECRET: 'test-only-jwt-secret-at-least-32-chars-long',
      JWT_EXPIRES_IN: '1d',
      CORS_ORIGIN: 'http://localhost:5173',
    });

    expect(env.PORT).toBe(4000);
    expect(env.DATABASE_URL).toContain('postgresql://');
    expect(env.JWT_SECRET).toBe('test-only-jwt-secret-at-least-32-chars-long');
    expect(env.JWT_EXPIRES_IN).toBe('1d');
  });

  it('rejects missing DATABASE_URL', () => {
    expect(() =>
      parseEnv({
        JWT_SECRET: 'test-only-jwt-secret-at-least-32-chars-long',
      }),
    ).toThrow(/DATABASE_URL/);
  });

  it('rejects missing or too-short JWT_SECRET', () => {
    expect(() =>
      parseEnv({
        DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/event_booking?schema=test',
      }),
    ).toThrow(/JWT_SECRET/);

    expect(() =>
      parseEnv({
        DATABASE_URL: 'postgresql://postgres:postgres@localhost:5432/event_booking?schema=test',
        JWT_SECRET: 'short',
      }),
    ).toThrow(/JWT_SECRET/);
  });
});
