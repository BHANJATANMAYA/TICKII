import { chromium } from '@playwright/test';
import { Prisma, PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const webDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(webDir, '../..');
const apiDir = path.join(repoRoot, 'apps/api');
const screenshotsDir = path.join(repoRoot, 'docs/screenshots');

const API_PORT = 4006;
const WEB_PORT = 5176;
const DB_URL =
  process.env.E2E_DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/event_booking?schema=test';

const prisma = new PrismaClient({ datasources: { db: { url: DB_URL } } });

function daysFromNow(days, hourUtc = 18) {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
}

async function waitForUrl(url, timeoutMs = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return;
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 300));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function seedScreenshotData() {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE',
  );

  const userHash = await bcrypt.hash('DemoUser123!', 10);
  const adminHash = await bcrypt.hash('DemoAdmin123!', 10);

  const user = await prisma.user.create({
    data: {
      name: 'Demo Attendee',
      email: 'demo@tickii.local',
      passwordHash: userHash,
      role: 'USER',
    },
  });

  await prisma.user.create({
    data: {
      name: 'Demo Admin',
      email: 'admin@tickii.local',
      passwordHash: adminHash,
      role: 'ADMIN',
    },
  });

  const jazz = await prisma.event.create({
    data: {
      eventCode: 'JAZZ-2027',
      name: 'Midnight Jazz Collective',
      venue: 'Blue Note Pavilion',
      category: 'Music',
      startsAt: daysFromNow(5, 20),
      ticketPrice: new Prisma.Decimal('49.99'),
      totalSeats: 120,
      availableSeats: 42,
    },
  });

  const conf = await prisma.event.create({
    data: {
      eventCode: 'TSCONF-2027',
      name: 'TypeScript & Systems Summit',
      venue: 'Grand Metro Convention Hall',
      category: 'Conference',
      startsAt: daysFromNow(12, 9),
      ticketPrice: new Prisma.Decimal('149.00'),
      totalSeats: 300,
      availableSeats: 185,
    },
  });

  const workshop = await prisma.event.create({
    data: {
      eventCode: 'TDD-LAB-01',
      name: 'Hands-On TDD Workshop',
      venue: 'Foundry Innovation Studio',
      category: 'Workshop',
      startsAt: daysFromNow(18, 14),
      ticketPrice: new Prisma.Decimal('29.50'),
      totalSeats: 40,
      availableSeats: 16,
    },
  });

  await prisma.event.create({
    data: {
      eventCode: 'SYMP-SOLD',
      name: 'Winter Philharmonic Gala',
      venue: 'Royal Opera Theater',
      category: 'Theater',
      startsAt: daysFromNow(22, 19),
      ticketPrice: new Prisma.Decimal('85.00'),
      totalSeats: 80,
      availableSeats: 0,
    },
  });

  await prisma.booking.create({
    data: {
      userId: user.id,
      eventId: jazz.id,
      ticketCount: 2,
      unitPrice: jazz.ticketPrice,
      totalPrice: jazz.ticketPrice.mul(2),
      status: 'CONFIRMED',
    },
  });

  await prisma.booking.create({
    data: {
      userId: user.id,
      eventId: workshop.id,
      ticketCount: 1,
      unitPrice: workshop.ticketPrice,
      totalPrice: workshop.ticketPrice,
      status: 'CANCELLED',
      cancelledAt: new Date(),
    },
  });

  return { jazz, conf };
}

async function run() {
  fs.mkdirSync(screenshotsDir, { recursive: true });
  const { jazz } = await seedScreenshotData();

  const apiProc = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['tsx', 'src/index.ts'],
    {
      cwd: apiDir,
      shell: process.platform === 'win32',
      env: {
        ...process.env,
        NODE_ENV: 'test',
        PORT: String(API_PORT),
        DATABASE_URL: DB_URL,
        JWT_SECRET: 'screenshot-only-jwt-secret-at-least-32-chars',
        JWT_EXPIRES_IN: '1d',
        CORS_ORIGIN: `http://localhost:${WEB_PORT}`,
      },
      stdio: 'ignore',
    },
  );

  const webProc = spawn(
    process.platform === 'win32' ? 'npx.cmd' : 'npx',
    ['vite', '--port', String(WEB_PORT), '--strictPort'],
    {
      cwd: webDir,
      shell: process.platform === 'win32',
      env: {
        ...process.env,
        VITE_API_PROXY_TARGET: `http://localhost:${API_PORT}`,
      },
      stdio: 'ignore',
    },
  );

  const browser = await chromium.launch();
  try {
    await waitForUrl(`http://localhost:${API_PORT}/api/events`);
    await waitForUrl(`http://localhost:${WEB_PORT}`);

    const baseUrl = `http://localhost:${WEB_PORT}`;

    // Desktop context
    const desktop = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await desktop.newPage();

    // 1. Public discovery (desktop)
    await page.goto(baseUrl);
    await page.getByText('Midnight Jazz Collective').waitFor();
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(screenshotsDir, '01-events-desktop.png'),
      fullPage: true,
    });

    // Sign in as Demo Attendee
    await page.goto(`${baseUrl}/login`);
    await page.getByLabel(/^email/i).fill('demo@tickii.local');
    await page.getByLabel(/password/i).fill('DemoUser123!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.getByText('Demo Attendee').waitFor();

    // 2. Event Detail & Booking (desktop)
    await page.goto(`${baseUrl}/events/${jazz.id}`);
    await page.getByLabel(/ticket quantity/i).fill('3');
    await page.getByText('$149.97').waitFor();
    await page.screenshot({
      path: path.join(screenshotsDir, '02-event-detail-booking-desktop.png'),
      fullPage: true,
    });

    // 3. My Bookings (desktop)
    await page.goto(`${baseUrl}/bookings`);
    await page.getByText('CONFIRMED', { exact: true }).waitFor();
    await page.screenshot({
      path: path.join(screenshotsDir, '03-my-bookings-desktop.png'),
      fullPage: true,
    });

    // Sign out & sign in as Demo Admin
    await page.getByRole('button', { name: /sign out/i }).click();
    await page.goto(`${baseUrl}/login`);
    await page.getByLabel(/^email/i).fill('admin@tickii.local');
    await page.getByLabel(/password/i).fill('DemoAdmin123!');
    await page.getByRole('button', { name: /sign in/i }).click();
    await page.getByRole('link', { name: /^admin$/i }).click();
    await page.getByRole('heading', { name: /admin event management/i }).waitFor();
    await page.getByText('Midnight Jazz Collective').waitFor();

    // 4. Admin Console (desktop)
    await page.screenshot({
      path: path.join(screenshotsDir, '04-admin-console-desktop.png'),
      fullPage: true,
    });
    await desktop.close();

    // Mobile context (390x844)
    const mobile = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const mPage = await mobile.newPage();

    // 5. Public discovery (mobile)
    await mPage.goto(baseUrl);
    await mPage.getByText('Midnight Jazz Collective').waitFor();
    await mPage.waitForTimeout(1000);
    await mPage.screenshot({
      path: path.join(screenshotsDir, '05-events-mobile.png'),
      fullPage: true,
    });

    // 6. My Bookings (mobile)
    await mPage.goto(`${baseUrl}/login`);
    await mPage.getByLabel(/^email/i).fill('demo@tickii.local');
    await mPage.getByLabel(/password/i).fill('DemoUser123!');
    await mPage.getByRole('button', { name: /sign in/i }).click();
    await mPage.getByRole('link', { name: /my bookings/i }).waitFor();
    await mPage.goto(`${baseUrl}/bookings`);
    await mPage.getByText('CONFIRMED', { exact: true }).waitFor();
    await mPage.screenshot({
      path: path.join(screenshotsDir, '06-my-bookings-mobile.png'),
      fullPage: true,
    });
    await mobile.close();

    console.log('Captured 6 screenshots under docs/screenshots/');
  } finally {
    await browser.close();
    apiProc.kill();
    webProc.kill();
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE',
    );
    await prisma.$disconnect();
  }
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
