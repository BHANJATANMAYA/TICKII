import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { disconnectDb, prisma, resetDatabase } from './helpers/db.js';

function futureIso(daysFromNow: number, hourUtc = 18): string {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

describe('Booking Cancellation API (POST /api/bookings/:id/cancel)', () => {
  const app = createApp();

  async function createAdminAndLogin(): Promise<{ token: string; userId: string }> {
    const passwordHash = await bcrypt.hash('AdminPassword123!', 10);
    const admin = await prisma.user.create({
      data: {
        name: 'Cancel Admin',
        email: 'admin-cancel@tickii.test',
        passwordHash,
        role: 'ADMIN',
      },
    });
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin-cancel@tickii.test',
      password: 'AdminPassword123!',
    });
    expect(res.status).toBe(200);
    return { token: res.body.token as string, userId: admin.id };
  }

  async function registerUser(
    name: string,
    email: string,
  ): Promise<{ token: string; userId: string }> {
    const res = await request(app).post('/api/auth/register').send({
      name,
      email,
      password: 'UserPassword123!',
    });
    expect(res.status).toBe(201);
    return { token: res.body.token as string, userId: res.body.user.id as string };
  }

  async function createEventAndBook(
    adminToken: string,
    userToken: string,
    opts: { totalSeats?: number; ticketCount?: number; ticketPrice?: string } = {},
  ) {
    const totalSeats = opts.totalSeats ?? 10;
    const ticketCount = opts.ticketCount ?? 3;
    const ticketPrice = opts.ticketPrice ?? '25.00';

    const eventRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `CAN-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        name: 'Cancellable Concert',
        venue: 'Grand Hall',
        category: 'Music',
        startsAt: futureIso(8),
        ticketPrice,
        totalSeats,
      });
    expect(eventRes.status).toBe(201);
    const eventId = eventRes.body.event.id as string;

    const bookRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${userToken}`)
      .send({ eventId, ticketCount });
    expect(bookRes.status).toBe(201);

    return {
      eventId,
      bookingId: bookRes.body.booking.id as string,
      totalSeats,
      ticketCount,
    };
  }

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await disconnectDb();
  });

  it('rejects unauthenticated cancellation with 401', async () => {
    const res = await request(app).post('/api/bookings/some-id/cancel');
    expect(res.status).toBe(401);
  });

  it('returns 404 when booking does not exist', async () => {
    const user = await registerUser('Alice', 'alice-missing@tickii.test');
    const res = await request(app)
      .post('/api/bookings/non-existent-booking/cancel')
      .set('Authorization', `Bearer ${user.token}`);

    expect(res.status).toBe(404);
    expect(res.body.error).toMatch(/not found/i);
  });

  it('rejects cancellation by non-owner (another USER or ADMIN) with 403 and keeps booking CONFIRMED', async () => {
    const admin = await createAdminAndLogin();
    const owner = await registerUser('Owner', 'owner@tickii.test');
    const otherUser = await registerUser('Other', 'other@tickii.test');

    const { eventId, bookingId } = await createEventAndBook(admin.token, owner.token, {
      totalSeats: 10,
      ticketCount: 4,
    });

    const otherRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUser.token}`);
    expect(otherRes.status).toBe(403);

    const adminRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${admin.token}`);
    expect(adminRes.status).toBe(403);

    const booking = await prisma.booking.findUnique({ where: { id: bookingId } });
    expect(booking?.status).toBe('CONFIRMED');
    expect(booking?.cancelledAt).toBeNull();

    const event = await prisma.event.findUnique({ where: { id: eventId } });
    expect(event?.availableSeats).toBe(6);
  });

  it('cancels a CONFIRMED booking, restores exact seats, preserves price snapshot, and sets cancelledAt', async () => {
    const admin = await createAdminAndLogin();
    const owner = await registerUser('Canceller', 'canceller@tickii.test');

    const { eventId, bookingId } = await createEventAndBook(admin.token, owner.token, {
      totalSeats: 10,
      ticketCount: 3,
      ticketPrice: '42.50',
    });

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking).toMatchObject({
      id: bookingId,
      userId: owner.userId,
      eventId,
      ticketCount: 3,
      unitPrice: '42.50',
      totalPrice: '127.50',
      status: 'CANCELLED',
    });
    expect(cancelRes.body.booking.cancelledAt).toEqual(expect.any(String));

    const eventAfter = await prisma.event.findUnique({ where: { id: eventId } });
    expect(eventAfter?.availableSeats).toBe(10);
    expect(eventAfter!.availableSeats).toBeLessThanOrEqual(eventAfter!.totalSeats);

    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${owner.token}`);
    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings[0].status).toBe('CANCELLED');
    expect(myBookings.body.bookings[0].unitPrice).toBe('42.50');
    expect(myBookings.body.bookings[0].totalPrice).toBe('127.50');
  });

  it('rejects already-cancelled booking with 409 and does not restore seats twice', async () => {
    const admin = await createAdminAndLogin();
    const owner = await registerUser('DoubleCancel', 'double@tickii.test');

    const { eventId, bookingId } = await createEventAndBook(admin.token, owner.token, {
      totalSeats: 10,
      ticketCount: 4,
    });

    const firstCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(firstCancel.status).toBe(200);

    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);
    expect(secondCancel.status).toBe(409);
    expect(secondCancel.body.error).toMatch(/already cancelled/i);

    const eventAfter = await prisma.event.findUnique({ where: { id: eventId } });
    expect(eventAfter?.availableSeats).toBe(10);
  });

  it('rejects cancellation at or after event startsAt with 400 and preserves CONFIRMED state and seats', async () => {
    const admin = await createAdminAndLogin();
    const owner = await registerUser('LateCancel', 'late@tickii.test');

    const { eventId, bookingId } = await createEventAndBook(admin.token, owner.token, {
      totalSeats: 10,
      ticketCount: 2,
    });

    // Move event startsAt into the past to simulate an event that has started
    await prisma.event.update({
      where: { id: eventId },
      data: { startsAt: new Date(Date.now() - 60 * 1000) },
    });

    const res = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${owner.token}`);

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/started|past/i);

    const bookingAfter = await prisma.booking.findUnique({ where: { id: bookingId } });
    expect(bookingAfter?.status).toBe('CONFIRMED');
    expect(bookingAfter?.cancelledAt).toBeNull();

    const eventAfter = await prisma.event.findUnique({ where: { id: eventId } });
    expect(eventAfter?.availableSeats).toBe(8);
  });

  it('handles concurrent cancellation requests safely with zero double seat restoration', async () => {
    const admin = await createAdminAndLogin();
    const owner = await registerUser('ConcurrentCancel', 'concurrent@tickii.test');

    const { eventId, bookingId } = await createEventAndBook(admin.token, owner.token, {
      totalSeats: 8,
      ticketCount: 5,
    });

    const [res1, res2] = await Promise.all([
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`),
      request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${owner.token}`),
    ]);

    const statuses = [res1.status, res2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([200, 409]);

    const eventAfter = await prisma.event.findUnique({ where: { id: eventId } });
    expect(eventAfter?.availableSeats).toBe(8);
    expect(eventAfter!.availableSeats).toBeLessThanOrEqual(eventAfter!.totalSeats);
  });
});
