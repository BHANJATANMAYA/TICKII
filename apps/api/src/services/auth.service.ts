import { Prisma, type Role, type User } from '@prisma/client';
import { getPrisma } from '../db/prisma.js';
import { HttpError } from '../errors/http-error.js';
import { signAuthToken } from '../utils/jwt.js';
import { hashPassword, verifyPassword } from '../utils/password.js';

export interface SafeUser {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: Date;
}

export interface AuthResponse {
  user: SafeUser;
  token: string;
}

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function toSafeUser(user: User): SafeUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
  };
}

function buildAuthResponse(user: User): AuthResponse {
  const safeUser = toSafeUser(user);
  const token = signAuthToken({
    sub: user.id,
    email: user.email,
    role: user.role,
  });
  return { user: safeUser, token };
}

/** Register a standard USER account and issue a signed JWT. */
export async function registerUser(input: RegisterInput): Promise<AuthResponse> {
  const prisma = getPrisma();
  const email = normalizeEmail(input.email);
  const name = input.name.trim();

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new HttpError(409, 'An account with this email already exists');
  }

  const passwordHash = await hashPassword(input.password);

  try {
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
        // Explicitly enforce USER role regardless of any client-supplied fields.
        role: 'USER',
      },
    });
    return buildAuthResponse(user);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new HttpError(409, 'An account with this email already exists');
    }
    throw err;
  }
}

/** Verify email and password credentials and issue a signed JWT. */
export async function loginUser(input: LoginInput): Promise<AuthResponse> {
  const prisma = getPrisma();
  const email = normalizeEmail(input.email);

  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    throw new HttpError(401, 'Invalid email or password');
  }

  const matches = await verifyPassword(input.password, user.passwordHash);
  if (!matches) {
    throw new HttpError(401, 'Invalid email or password');
  }

  return buildAuthResponse(user);
}
