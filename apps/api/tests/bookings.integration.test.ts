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

function pastIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

describe('Bookings API (/api/bookings)', () => {
  const app = createApp();

  async function createAdminAndLogin(): Promise<string> {
    const passwordHash = await bcrypt.hash('AdminPassword123!', 10);
    await prisma.user.create({
      data: {
        name: 'Booking Admin',
        email: 'admin-booking@tickii.test',
        passwordHash,
        role: 'ADMIN',
      },
    });
    const res = await request(app).post('/api/auth/login').send({
      email: 'admin-booking@tickii.test',
      password: 'AdminPassword123!',
    });
    expect(res.status).toBe(200);
    return res.body.token as string;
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
    return {
      token: res.body.token as string,
      userId: res.body.user.id as string,
    };
  }

  async function createUpcomingEvent(
    adminToken: string,
    overrides: Partial<{
      eventCode: string;
      name: string;
      ticketPrice: string;
      totalSeats: number;
      startsAt: string;
    }> = {},
  ) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: overrides.eventCode ?? 'BOOK-001',
        name: overrides.name ?? 'Live Indie Concert',
        venue: 'City Arena',
        category: 'Music',
        startsAt: overrides.startsAt ?? futureIso(7),
        ticketPrice: overrides.ticketPrice ?? '49.99',
        totalSeats: overrides.totalSeats ?? 10,
      });
    expect(res.status).toBe(201);
    return res.body.event as {
      id: string;
      eventCode: string;
      ticketPrice: string;
      totalSeats: number;
      availableSeats: number;
    };
  }

  beforeEach(async () => {
    await resetDatabase();
  });

  afterAll(async () => {
    await resetDatabase();
    await disconnectDb();
  });

  describe('Authentication & ownership', () => {
    it('rejects unauthenticated POST /api/bookings and GET /api/bookings/me with 401', async () => {
      const createRes = await request(app).post('/api/bookings').send({
        eventId: 'some-event',
        ticketCount: 1,
      });
      expect(createRes.status).toBe(401);

      const listRes = await request(app).get('/api/bookings/me');
      expect(listRes.status).toBe(401);
    });

    it('creates booking for authenticated user only (ignoring spoofed userId) and isolates GET /api/bookings/me', async () => {
      const adminToken = await createAdminAndLogin();
      const event = await createUpcomingEvent(adminToken, { totalSeats: 20 });
      const alice = await registerUser('Alice', 'alice-book@tickii.test');
      const bob = await registerUser('Bob', 'bob-book@tickii.test');

      const aliceBooking = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${alice.token}`)
        .send({
          eventId: event.id,
          ticketCount: 2,
          userId: bob.userId,
        });

      expect(aliceBooking.status).toBe(201);
      expect(aliceBooking.body.booking.userId).toBe(alice.userId);

      const bobBooking = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${bob.token}`)
        .send({
          eventId: event.id,
          ticketCount: 1,
        });
      expect(bobBooking.status).toBe(201);

      const aliceList = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${alice.token}`);
      expect(aliceList.status).toBe(200);
      expect(aliceList.body.bookings).toHaveLength(1);
      expect(aliceList.body.bookings[0].userId).toBe(alice.userId);
      expect(aliceList.body.bookings[0].ticketCount).toBe(2);

      const bobList = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${bob.token}`);
      expect(bobList.status).toBe(200);
      expect(bobList.body.bookings).toHaveLength(1);
      expect(bobList.body.bookings[0].userId).toBe(bob.userId);
      expect(bobList.body.bookings[0].ticketCount).toBe(1);
    });
  });

  describe('POST /api/bookings (Creation, Validation, Snapshots, Concurrency)', () => {
    it('books tickets, decrements availableSeats, computes Decimal totalPrice, and preserves unitPrice snapshot after price update', async () => {
      const adminToken = await createAdminAndLogin();
      const event = await createUpcomingEvent(adminToken, {
        ticketPrice: '19.99',
        totalSeats: 10,
      });
      const user = await registerUser('Buyer', 'buyer@tickii.test');

      const bookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({
          eventId: event.id,
          ticketCount: 3,
        });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking).toMatchObject({
        userId: user.userId,
        eventId: event.id,
        ticketCount: 3,
        unitPrice: '19.99',
        totalPrice: '59.97',
        status: 'CONFIRMED',
      });
      expect(bookRes.body.booking.id).toEqual(expect.any(String));
      expect(bookRes.body.booking.bookedAt).toEqual(expect.any(String));

      // Verify seats updated in event discovery (totalSeats unchanged, availableSeats = 7)
      const eventRes = await request(app).get(`/api/events/${event.id}`);
      expect(eventRes.status).toBe(200);
      expect(eventRes.body.event.totalSeats).toBe(10);
      expect(eventRes.body.event.availableSeats).toBe(7);

      // Admin updates event price; historical booking snapshot must remain 19.99 / 59.97
      const priceUpdate = await request(app)
        .patch(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ ticketPrice: '99.00' });
      expect(priceUpdate.status).toBe(200);

      const myBookings = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user.token}`);
      expect(myBookings.status).toBe(200);
      expect(myBookings.body.bookings[0]).toMatchObject({
        unitPrice: '19.99',
        totalPrice: '59.97',
        status: 'CONFIRMED',
        event: {
          id: event.id,
          eventCode: 'BOOK-001',
          name: 'Live Indie Concert',
        },
      });
    });

    it('rejects non-positive, non-integer, or missing ticketCount with 400', async () => {
      const adminToken = await createAdminAndLogin();
      const event = await createUpcomingEvent(adminToken);
      const user = await registerUser('Validator', 'validator@tickii.test');

      for (const badCount of [0, -2, 1.5, '2', null]) {
        const res = await request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${user.token}`)
          .send({ eventId: event.id, ticketCount: badCount });
        expect(res.status).toBe(400);
      }

      const missingEventId = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ ticketCount: 1 });
      expect(missingEventId.status).toBe(400);
    });

    it('rejects booking for missing or soft-deleted events with 404', async () => {
      const adminToken = await createAdminAndLogin();
      const event = await createUpcomingEvent(adminToken);
      const user = await registerUser('DeletedCheck', 'deleted-check@tickii.test');

      const missingRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ eventId: 'non-existent-event', ticketCount: 1 });
      expect(missingRes.status).toBe(404);

      const delRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);

      const deletedBookRes = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ eventId: event.id, ticketCount: 1 });
      expect(deletedBookRes.status).toBe(404);
    });

    it('rejects booking for past/started events with 400 and preserves seats', async () => {
      const user = await registerUser('PastCheck', 'past-check@tickii.test');

      await prisma.event.create({
        data: {
          id: 'past-booking-event',
          eventCode: 'PAST-BOOK-01',
          name: 'Already Started Show',
          venue: 'Old Hall',
          category: 'Music',
          startsAt: new Date(pastIso(1)),
          ticketPrice: '30.00',
          totalSeats: 20,
          availableSeats: 20,
        },
      });

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ eventId: 'past-booking-event', ticketCount: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error).toMatch(/past|started/i);

      const unchanged = await prisma.event.findUnique({
        where: { id: 'past-booking-event' },
      });
      expect(unchanged?.availableSeats).toBe(20);
    });

    it('rejects booking when requested tickets exceed availableSeats with 409', async () => {
      const adminToken = await createAdminAndLogin();
      const event = await createUpcomingEvent(adminToken, { totalSeats: 4 });
      const user = await registerUser('OverBook', 'overbook@tickii.test');

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ eventId: event.id, ticketCount: 5 });

      expect(res.status).toBe(409);
      expect(res.body.error).toMatch(/seat/i);

      const eventAfter = await request(app).get(`/api/events/${event.id}`);
      expect(eventAfter.body.event.availableSeats).toBe(4);
    });

    it('prevents overselling under concurrent booking requests', async () => {
      const adminToken = await createAdminAndLogin();
      const event = await createUpcomingEvent(adminToken, {
        eventCode: 'RACE-001',
        totalSeats: 5,
      });
      const user1 = await registerUser('Racer One', 'racer1@tickii.test');
      const user2 = await registerUser('Racer Two', 'racer2@tickii.test');

      const [res1, res2] = await Promise.all([
        request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${user1.token}`)
          .send({ eventId: event.id, ticketCount: 4 }),
        request(app)
          .post('/api/bookings')
          .set('Authorization', `Bearer ${user2.token}`)
          .send({ eventId: event.id, ticketCount: 4 }),
      ]);

      const statuses = [res1.status, res2.status].sort((a, b) => a - b);
      expect(statuses).toEqual([201, 409]);

      const eventAfter = await request(app).get(`/api/events/${event.id}`);
      expect(eventAfter.body.event.availableSeats).toBe(1);
    });

    it('computes exact Decimal totalPrice without JS float rounding error (0.10 * 3 = 0.30)', async () => {
      const adminToken = await createAdminAndLogin();
      const event = await createUpcomingEvent(adminToken, {
        eventCode: 'DEC-01',
        ticketPrice: '0.10',
        totalSeats: 10,
      });
      const user = await registerUser('DecimalUser', 'decimal@tickii.test');

      const res = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ eventId: event.id, ticketCount: 3 });

      expect(res.status).toBe(201);
      expect(res.body.booking.unitPrice).toBe('0.10');
      expect(res.body.booking.totalPrice).toBe('0.30');
    });
  });

  describe('GET /api/bookings/me (Ordering)', () => {
    it('returns empty array when user has no bookings and orders bookings newest first', async () => {
      const adminToken = await createAdminAndLogin();
      const eventA = await createUpcomingEvent(adminToken, { eventCode: 'ORD-A', name: 'Event A' });
      const eventB = await createUpcomingEvent(adminToken, { eventCode: 'ORD-B', name: 'Event B' });
      const user = await registerUser('HistoryUser', 'history@tickii.test');

      const emptyRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user.token}`);
      expect(emptyRes.status).toBe(200);
      expect(emptyRes.body.bookings).toEqual([]);

      const first = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ eventId: eventA.id, ticketCount: 1 });
      expect(first.status).toBe(201);

      const second = await request(app)
        .post('/api/bookings')
        .set('Authorization', `Bearer ${user.token}`)
        .send({ eventId: eventB.id, ticketCount: 2 });
      expect(second.status).toBe(201);

      const listRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${user.token}`);
      expect(listRes.status).toBe(200);
      expect(listRes.body.bookings).toHaveLength(2);
      expect(listRes.body.bookings[0].event.eventCode).toBe('ORD-B');
      expect(listRes.body.bookings[1].event.eventCode).toBe('ORD-A');
    });
  });
});
