import { getPrisma } from '../../src/db/prisma.js';

export const prisma = getPrisma();

export async function resetAuthTables(): Promise<void> {
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "users" RESTART IDENTITY CASCADE');
}

export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
}
