import { expect, test } from '@playwright/test';
import { Prisma, PrismaClient } from '@prisma/client';

const E2E_DATABASE_URL =
  process.env.E2E_DATABASE_URL ||
  'postgresql://postgres:postgres@localhost:5432/event_booking?schema=test';

const prisma = new PrismaClient({
  datasources: { db: { url: E2E_DATABASE_URL } },
});

function daysFromNow(days: number, hourUtc = 18): Date {
  const date = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date;
}

function toLocalDateTimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

test.describe('TICKII End-to-End Flows', () => {
  test.beforeEach(async () => {
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE',
    );
  });

  test.afterAll(async () => {
    await prisma.$executeRawUnsafe(
      'TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE',
    );
    await prisma.$disconnect();
  });

  test('covers register, discovery/filter, booking, owner isolation, cancellation, sold-out/started guards, and admin CRUD', async ({
    page,
    request,
  }) => {
    // Seed initial upcoming, sold-out, and past events in isolated ?schema=test
    const upcomingEvent = await prisma.event.create({
      data: {
        eventCode: 'E2E-JAZZ-01',
        name: 'E2E Midnight Jazz',
        venue: 'Blue Note Hall',
        category: 'Music',
        startsAt: daysFromNow(6, 20),
        ticketPrice: new Prisma.Decimal('19.99'),
        totalSeats: 20,
        availableSeats: 20,
      },
    });

    await prisma.event.create({
      data: {
        eventCode: 'E2E-CONF-02',
        name: 'E2E TypeScript Conf',
        venue: 'Metro Convention Center',
        category: 'Conference',
        startsAt: daysFromNow(10, 9),
        ticketPrice: new Prisma.Decimal('99.00'),
        totalSeats: 100,
        availableSeats: 100,
      },
    });

    const soldOutEvent = await prisma.event.create({
      data: {
        eventCode: 'E2E-SOLD-03',
        name: 'E2E Sold Out Show',
        venue: 'Small Theater',
        category: 'Theater',
        startsAt: daysFromNow(8, 19),
        ticketPrice: new Prisma.Decimal('45.00'),
        totalSeats: 10,
        availableSeats: 0,
      },
    });

    const startedEvent = await prisma.event.create({
      data: {
        eventCode: 'E2E-PAST-04',
        name: 'E2E Started Event',
        venue: 'Old Venue',
        category: 'Music',
        startsAt: new Date(Date.now() - 60 * 60 * 1000),
        ticketPrice: new Prisma.Decimal('25.00'),
        totalSeats: 30,
        availableSeats: 30,
      },
    });

    // 1. Public browse, search, filter, and empty state
    await page.goto('/');
    await expect(page.getByText('E2E Midnight Jazz')).toBeVisible();
    await expect(page.getByText('E2E TypeScript Conf')).toBeVisible();
    await expect(page.getByText('E2E Sold Out Show')).toBeVisible();
    await expect(page.getByText('E2E Started Event')).toHaveCount(0);

    await page.getByLabel(/search events/i).fill('jazz');
    await page.getByRole('button', { name: /apply filters/i }).click();
    await expect(page.getByText('E2E Midnight Jazz')).toBeVisible();
    await expect(page.getByText('E2E TypeScript Conf')).toHaveCount(0);

    // Empty state on unmatched search
    await page.getByLabel(/search events/i).fill('no-such-event-xyz');
    await page.getByRole('button', { name: /apply filters/i }).click();
    await expect(page.getByText(/no upcoming events found/i)).toBeVisible();

    await page.getByRole('button', { name: /^clear$/i }).click();
    await expect(page.getByText('E2E Midnight Jazz')).toBeVisible();

    // 2. Register user (USER role only; no role input) & verify Admin route rejected
    await page.getByRole('link', { name: /^register$/i }).click();
    await expect(page.getByLabel(/role/i)).toHaveCount(0);
    await page.getByLabel(/full name/i).fill('Alice Member');
    await page.getByLabel(/^email/i).fill('alice-e2e@tickii.test');
    await page.getByLabel(/password/i).fill('StrongPassword123!');
    await page.getByRole('button', { name: /create account/i }).click();

    await expect(page.getByText('Alice Member')).toBeVisible();
    await expect(page.getByRole('link', { name: /^admin$/i })).toHaveCount(0);

    await page.goto('/admin');
    await expect(page.getByText(/admin access required/i)).toBeVisible();

    // 3. Sold-out and started event UI checks
    await page.goto(`/events/${soldOutEvent.id}`);
    await expect(page.getByText(/sold out — no seats/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /confirm booking/i })).toHaveCount(0);

    await page.goto(`/events/${startedEvent.id}`);
    await expect(page.getByText(/already started/i)).toBeVisible();
    await expect(page.getByRole('button', { name: /confirm booking/i })).toHaveCount(0);

    // 4. Book 3 tickets on E2E Midnight Jazz (19.99 * 3 = $59.97)
    await page.goto(`/events/${upcomingEvent.id}`);
    const qtyInput = page.getByLabel(/ticket quantity/i);
    await qtyInput.fill('3');
    await expect(page.getByText('$59.97')).toBeVisible();
    await page.getByRole('button', { name: /confirm booking/i }).click();
    await expect(page.getByText(/booking confirmed!/i)).toBeVisible();
    await expect(page.getByText('17 / 20 available')).toBeVisible();

    // Capture Alice's booking ID via My Bookings
    await page.getByRole('link', { name: /view my bookings/i }).click();
    await expect(page.getByRole('heading', { name: /my bookings/i })).toBeVisible();
    await expect(page.getByText('CONFIRMED', { exact: true })).toBeVisible();
    await expect(page.getByText('$59.97')).toBeVisible();

    // 5. Register Bob in a separate API/browser check: Bob must not see Alice's booking or cancel it
    const bobRes = await request.post('http://localhost:4005/api/auth/register', {
      data: {
        name: 'Bob Member',
        email: 'bob-e2e@tickii.test',
        password: 'StrongPassword123!',
      },
    });
    expect(bobRes.status()).toBe(201);
    const bobBody = (await bobRes.json()) as { token: string };

    const bobBookingsRes = await request.get('http://localhost:4005/api/bookings/me', {
      headers: { Authorization: `Bearer ${bobBody.token}` },
    });
    expect(bobBookingsRes.status()).toBe(200);
    expect((await bobBookingsRes.json()).bookings).toEqual([]);

    const aliceBookingRow = await prisma.booking.findFirstOrThrow();
    const bobCancelAttempt = await request.post(
      `http://localhost:4005/api/bookings/${aliceBookingRow.id}/cancel`,
      { headers: { Authorization: `Bearer ${bobBody.token}` } },
    );
    expect(bobCancelAttempt.status()).toBe(403);

    // 6. Owner cancels booking and restores seats (17 -> 20)
    await page.getByRole('button', { name: /cancel booking/i }).click();
    await expect(page.getByText('CANCELLED', { exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: /cancel booking/i })).toHaveCount(0);

    await page.goto(`/events/${upcomingEvent.id}`);
    await expect(page.getByText('20 / 20 available')).toBeVisible();

    // Sign out Alice
    await page.getByRole('button', { name: /sign out/i }).click();

    // 7. Admin flow: register admin user and promote via documented PostgreSQL promotion
    await page.goto('/register');
    await page.getByLabel(/full name/i).fill('Admin User');
    await page.getByLabel(/^email/i).fill('admin-e2e@tickii.test');
    await page.getByLabel(/password/i).fill('AdminPassword123!');
    await page.getByRole('button', { name: /create account/i }).click();
    await expect(page.getByText('Admin User')).toBeVisible();

    await prisma.user.update({
      where: { email: 'admin-e2e@tickii.test' },
      data: { role: 'ADMIN' },
    });

    // Re-login so JWT carries ADMIN role
    await page.getByRole('button', { name: /sign out/i }).click();
    await page.goto('/login');
    await page.getByLabel(/^email/i).fill('admin-e2e@tickii.test');
    await page.getByLabel(/password/i).fill('AdminPassword123!');
    await page.getByRole('button', { name: /sign in/i }).click();

    await expect(page.getByRole('link', { name: /^admin$/i })).toBeVisible();
    await page.getByRole('link', { name: /^admin$/i }).click();
    await expect(page.getByRole('heading', { name: /admin event management/i })).toBeVisible();

    // Admin creates a new event
    await page.getByLabel(/event code/i).first().fill('E2E-NEW-99');
    await page.getByLabel(/^name/i).first().fill('E2E Symphony Night');
    await page.getByLabel(/^venue/i).first().fill('Opera House');
    await page.getByLabel(/^category/i).first().fill('Theater');
    await page.getByLabel(/^starts at/i).first().fill(toLocalDateTimeInput(daysFromNow(14, 19)));
    await page.getByLabel(/price \(\$\)/i).first().fill('75.00');
    await page.getByLabel(/total seats/i).fill('50');
    await page.getByRole('button', { name: /create event/i }).click();

    await expect(page.getByText(/created event e2e-new-99/i)).toBeVisible();
    await expect(page.getByText('E2E Symphony Night')).toBeVisible();

    // Admin adds 15 seats to E2E-NEW-99 (50 -> 65)
    await page.getByLabel(/add seats for e2e-new-99/i).fill('15');
    const newEventCard = page.locator('article', { hasText: 'E2E-NEW-99' });
    await newEventCard.getByRole('button', { name: /add seats/i }).click();
    await expect(page.getByText(/added 15 seats to e2e-new-99/i)).toBeVisible();
    await expect(newEventCard.getByText('65/65 seats available')).toBeVisible();

    // Admin edits event metadata
    await newEventCard.getByRole('button', { name: /^edit$/i }).click();
    await page.locator('#edit-name').fill('E2E Symphony Gala');
    await page.getByRole('button', { name: /save changes/i }).click();
    await expect(page.getByText(/updated event e2e-new-99/i)).toBeVisible();
    await expect(page.getByText('E2E Symphony Gala')).toBeVisible();

    // Admin soft-deletes E2E-NEW-99 -> removed from public discovery
    const updatedCard = page.locator('article', { hasText: 'E2E-NEW-99' });
    await updatedCard.getByRole('button', { name: /^delete$/i }).click();
    await expect(page.getByText(/soft-deleted event e2e-new-99/i)).toBeVisible();

    await page.goto('/');
    await expect(page.getByText('E2E Symphony Gala')).toHaveCount(0);
  });
});
