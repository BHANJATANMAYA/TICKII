import { getPrisma } from '../../src/db/prisma.js';

export const prisma = getPrisma();

export async function resetDatabase(): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE',
  );
}

export const resetAuthTables = resetDatabase;

export async function disconnectDb(): Promise<void> {
  await prisma.$disconnect();
}
