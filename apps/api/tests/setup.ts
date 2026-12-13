import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const apiRoot = path.resolve(__dirname, '../..');

dotenv.config({ path: path.join(apiRoot, '.env.test') });
dotenv.config({ path: path.join(apiRoot, '.env') });

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ??
  'postgresql://postgres:postgres@localhost:5432/event_booking?schema=test';
process.env.JWT_SECRET =
  process.env.JWT_SECRET ?? 'test-only-jwt-secret-at-least-32-chars-long';
process.env.JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN ?? '1d';
process.env.CORS_ORIGIN = process.env.CORS_ORIGIN ?? 'http://localhost:5173';
