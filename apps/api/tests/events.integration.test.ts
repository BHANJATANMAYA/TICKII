import bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import { disconnectDb, prisma, resetAuthTables } from './helpers/db.js';

function futureIso(daysFromNow: number, hourUtc = 18): string {
  const date = new Date(Date.now() + daysFromNow * 24 * 60 * 60 * 1000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

function pastIso(daysAgo: number): string {
  const date = new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000);
  return date.toISOString();
}

describe('Events API (/api/events)', () => {
  const app = createApp();

  async function createAdminAndLogin(): Promise<string> {
    const passwordHash = await bcrypt.hash('AdminPassword123!', 10);
    await prisma.user.create({
      data: {
        name: 'System Admin',
        email: 'admin@tickii.test',
        passwordHash,
        role: 'ADMIN',
      },
    });

    const loginRes = await request(app).post('/api/auth/login').send({
      email: 'admin@tickii.test',
      password: 'AdminPassword123!',
    });
    expect(loginRes.status).toBe(200);
    return loginRes.body.token as string;
  }

  async function registerUserAndGetToken(): Promise<string> {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Regular User',
      email: 'user@tickii.test',
      password: 'UserPassword123!',
    });
    expect(res.status).toBe(201);
    return res.body.token as string;
  }

  beforeEach(async () => {
    await resetAuthTables();
  });

  afterAll(async () => {
    await resetAuthTables();
    await disconnectDb();
  });

  describe('Authentication and ADMIN authorization on mutations', () => {
    it('rejects unauthenticated requests to event mutation endpoints with 401', async () => {
      const createRes = await request(app).post('/api/events').send({
        eventCode: 'UNAUTH-01',
        name: 'Unauthorized Event',
        venue: 'Main Hall',
        category: 'Music',
        startsAt: futureIso(5),
        ticketPrice: '25.00',
        totalSeats: 100,
      });
      expect(createRes.status).toBe(401);

      const updateRes = await request(app).patch('/api/events/non-existent').send({
        name: 'Updated Name',
      });
      expect(updateRes.status).toBe(401);

      const deleteRes = await request(app).delete('/api/events/non-existent');
      expect(deleteRes.status).toBe(401);

      const seatsRes = await request(app)
        .post('/api/events/non-existent/seats')
        .send({ additionalSeats: 10 });
      expect(seatsRes.status).toBe(401);
    });

    it('rejects non-admin USER requests to event mutation endpoints with 403', async () => {
      const userToken = await registerUserAndGetToken();

      const createRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userToken}`)
        .send({
          eventCode: 'USER-01',
          name: 'User Attempt Event',
          venue: 'Main Hall',
          category: 'Music',
          startsAt: futureIso(5),
          ticketPrice: '25.00',
          totalSeats: 100,
        });
      expect(createRes.status).toBe(403);

      const updateRes = await request(app)
        .patch('/api/events/non-existent')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ name: 'Updated' });
      expect(updateRes.status).toBe(403);

      const deleteRes = await request(app)
        .delete('/api/events/non-existent')
        .set('Authorization', `Bearer ${userToken}`);
      expect(deleteRes.status).toBe(403);

      const seatsRes = await request(app)
        .post('/api/events/non-existent/seats')
        .set('Authorization', `Bearer ${userToken}`)
        .send({ additionalSeats: 10 });
      expect(seatsRes.status).toBe(403);
    });
  });

  describe('POST /api/events (Admin Create)', () => {
    it('creates an event with availableSeats initialized to totalSeats and Decimal ticketPrice', async () => {
      const adminToken = await createAdminAndLogin();
      const startsAt = futureIso(10);

      const res = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'CONF-2027',
          name: 'TypeScript Summit',
          venue: 'Grand Convention Center',
          category: 'Conference',
          startsAt,
          ticketPrice: '149.99',
          totalSeats: 250,
        });

      expect(res.status).toBe(201);
      expect(res.body.event).toMatchObject({
        eventCode: 'CONF-2027',
        name: 'TypeScript Summit',
        venue: 'Grand Convention Center',
        category: 'Conference',
        ticketPrice: '149.99',
        totalSeats: 250,
        availableSeats: 250,
        deletedAt: null,
      });
      expect(res.body.event.id).toEqual(expect.any(String));
      expect(res.body.event.startsAt).toBe(startsAt);
    });

    it('rejects duplicate eventCode (case-insensitive) with 409', async () => {
      const adminToken = await createAdminAndLogin();

      const first = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'ROCK-001',
          name: 'Rock Night',
          venue: 'Arena A',
          category: 'Music',
          startsAt: futureIso(7),
          ticketPrice: '50.00',
          totalSeats: 100,
        });
      expect(first.status).toBe(201);

      const dup = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'rock-001',
          name: 'Rock Night Duplicate',
          venue: 'Arena B',
          category: 'Music',
          startsAt: futureIso(8),
          ticketPrice: '60.00',
          totalSeats: 80,
        });
      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/eventCode|already/i);
    });

    it('rejects invalid fields, non-positive seats, and invalid/negative prices with 400', async () => {
      const adminToken = await createAdminAndLogin();

      const badSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'BAD-SEATS',
          name: 'Bad Seats Event',
          venue: 'Hall',
          category: 'Tech',
          startsAt: futureIso(3),
          ticketPrice: '10.00',
          totalSeats: 0,
        });
      expect(badSeats.status).toBe(400);

      const floatSeats = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'FLOAT-SEATS',
          name: 'Float Seats Event',
          venue: 'Hall',
          category: 'Tech',
          startsAt: futureIso(3),
          ticketPrice: '10.00',
          totalSeats: 10.5,
        });
      expect(floatSeats.status).toBe(400);

      const negativePrice = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'NEG-PRICE',
          name: 'Negative Price Event',
          venue: 'Hall',
          category: 'Tech',
          startsAt: futureIso(3),
          ticketPrice: '-5.00',
          totalSeats: 50,
        });
      expect(negativePrice.status).toBe(400);

      const threeDecimals = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEC-PRICE',
          name: 'Precision Price Event',
          venue: 'Hall',
          category: 'Tech',
          startsAt: futureIso(3),
          ticketPrice: '19.999',
          totalSeats: 50,
        });
      expect(threeDecimals.status).toBe(400);
    });
  });

  describe('PATCH /api/events/:id (Admin Update)', () => {
    it('updates event metadata and ticketPrice, but forbids direct seat changes', async () => {
      const adminToken = await createAdminAndLogin();
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'UPD-01',
          name: 'Original Name',
          venue: 'Old Venue',
          category: 'Workshop',
          startsAt: futureIso(10),
          ticketPrice: '30.00',
          totalSeats: 40,
        });
      const eventId = created.body.event.id as string;

      const updated = await request(app)
        .patch(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'Updated Name',
          venue: 'New Venue',
          ticketPrice: '45.50',
        });

      expect(updated.status).toBe(200);
      expect(updated.body.event).toMatchObject({
        id: eventId,
        name: 'Updated Name',
        venue: 'New Venue',
        ticketPrice: '45.50',
        totalSeats: 40,
        availableSeats: 40,
      });

      const directSeatChange = await request(app)
        .patch(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ totalSeats: 999 });
      expect(directSeatChange.status).toBe(400);

      const directAvailChange = await request(app)
        .patch(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ availableSeats: 10 });
      expect(directAvailChange.status).toBe(400);
    });
  });

  describe('POST /api/events/:id/seats (Admin Add Seats)', () => {
    it('increments both totalSeats and availableSeats and rejects invalid seat counts', async () => {
      const adminToken = await createAdminAndLogin();
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'SEAT-01',
          name: 'Seat Expansion Show',
          venue: 'Theater 1',
          category: 'Theater',
          startsAt: futureIso(12),
          ticketPrice: '75.00',
          totalSeats: 50,
        });
      const eventId = created.body.event.id as string;

      const added = await request(app)
        .post(`/api/events/${eventId}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: 25 });

      expect(added.status).toBe(200);
      expect(added.body.event.totalSeats).toBe(75);
      expect(added.body.event.availableSeats).toBe(75);

      const zeroSeats = await request(app)
        .post(`/api/events/${eventId}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: 0 });
      expect(zeroSeats.status).toBe(400);

      const negativeSeats = await request(app)
        .post(`/api/events/${eventId}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: -10 });
      expect(negativeSeats.status).toBe(400);

      const floatSeats = await request(app)
        .post(`/api/events/${eventId}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: 3.5 });
      expect(floatSeats.status).toBe(400);
    });
  });

  describe('DELETE /api/events/:id (Admin Soft Delete)', () => {
    it('soft-deletes an event, keeps the DB row, hides it from discovery, and rejects further mutations', async () => {
      const adminToken = await createAdminAndLogin();
      const created = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'DEL-01',
          name: 'Removable Event',
          venue: 'Club X',
          category: 'Comedy',
          startsAt: futureIso(9),
          ticketPrice: '20.00',
          totalSeats: 60,
        });
      const eventId = created.body.event.id as string;

      const delRes = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(200);
      expect(delRes.body.event.deletedAt).toEqual(expect.any(String));

      // Row still exists in PostgreSQL with non-null deleted_at
      const rows = await prisma.$queryRawUnsafe<Array<{ id: string; deleted_at: Date | null }>>(
        'SELECT id, deleted_at FROM "events" WHERE id = $1',
        eventId,
      );
      expect(rows).toHaveLength(1);
      expect(rows[0]!.deleted_at).not.toBeNull();

      // Hidden from public discovery and detail lookup
      const listRes = await request(app).get('/api/events');
      expect(listRes.status).toBe(200);
      expect(listRes.body.events.map((e: { id: string }) => e.id)).not.toContain(eventId);

      const getDeleted = await request(app).get(`/api/events/${eventId}`);
      expect(getDeleted.status).toBe(404);

      // Mutations and second delete fail with 404
      const updateDeleted = await request(app)
        .patch(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Should Fail' });
      expect(updateDeleted.status).toBe(404);

      const seatsDeleted = await request(app)
        .post(`/api/events/${eventId}/seats`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: 5 });
      expect(seatsDeleted.status).toBe(404);

      const secondDelete = await request(app)
        .delete(`/api/events/${eventId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(secondDelete.status).toBe(404);
    });

    it('returns 404 for non-existent event mutations', async () => {
      const adminToken = await createAdminAndLogin();

      const updateRes = await request(app)
        .patch('/api/events/does-not-exist')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ name: 'Nope' });
      expect(updateRes.status).toBe(404);

      const seatsRes = await request(app)
        .post('/api/events/does-not-exist/seats')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ additionalSeats: 5 });
      expect(seatsRes.status).toBe(404);

      const delRes = await request(app)
        .delete('/api/events/does-not-exist')
        .set('Authorization', `Bearer ${adminToken}`);
      expect(delRes.status).toBe(404);
    });
  });

  describe('GET /api/events (Public Upcoming Listing & Search/Filter)', () => {
    it('lists only upcoming non-deleted events in deterministic order and supports composable filters', async () => {
      const adminToken = await createAdminAndLogin();

      const day5 = futureIso(5, 19);
      const day10 = futureIso(10, 20);
      const day20 = futureIso(20, 15);
      const day5DateStr = day5.slice(0, 10);
      const day10DateStr = day10.slice(0, 10);

      // Create upcoming events via admin endpoint
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'JAZZ-05',
          name: 'Midnight Jazz Night',
          venue: 'Blue Note Hall',
          category: 'Music',
          startsAt: day5,
          ticketPrice: '40.00',
          totalSeats: 120,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'TS-10',
          name: 'TypeScript Architecture Day',
          venue: 'Tech Park Auditorium',
          category: 'Conference',
          startsAt: day10,
          ticketPrice: '95.00',
          totalSeats: 300,
        });

      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: 'JAZZ-20',
          name: 'Sunday Jazz Brunch',
          venue: 'Riverside Stage',
          category: 'Music',
          startsAt: day20,
          ticketPrice: '25.00',
          totalSeats: 80,
        });

      // Seed a past event directly in DB to verify past events are excluded
      await prisma.$executeRawUnsafe(
        `INSERT INTO "events" ("id", "event_code", "name", "venue", "category", "starts_at", "ticket_price", "total_seats", "available_seats", "updated_at")
         VALUES ($1, $2, $3, $4, $5, $6::timestamptz, $7::decimal, $8, $9, NOW())`,
        'past-event-1',
        'PAST-01',
        'Past Jazz Concert',
        'Blue Note Hall',
        'Music',
        pastIso(2),
        '40.00',
        100,
        100,
      );

      // Unauthenticated listing returns only 3 upcoming events sorted by startsAt asc
      const allRes = await request(app).get('/api/events');
      expect(allRes.status).toBe(200);
      expect(allRes.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'JAZZ-05',
        'TS-10',
        'JAZZ-20',
      ]);

      // Filter by name (case-insensitive)
      const byName = await request(app).get('/api/events').query({ name: 'jazz' });
      expect(byName.status).toBe(200);
      expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'JAZZ-05',
        'JAZZ-20',
      ]);

      // Filter by venue (case-insensitive)
      const byVenue = await request(app).get('/api/events').query({ venue: 'tech park' });
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['TS-10']);

      // Filter by category (case-insensitive)
      const byCategory = await request(app).get('/api/events').query({ category: 'music' });
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'JAZZ-05',
        'JAZZ-20',
      ]);

      // Filter by single date (YYYY-MM-DD)
      const byDate = await request(app).get('/api/events').query({ date: day5DateStr });
      expect(byDate.status).toBe(200);
      expect(byDate.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'JAZZ-05',
      ]);

      // Filter by date range + price range + category (composable)
      const composed = await request(app).get('/api/events').query({
        category: 'music',
        startDate: day5DateStr,
        endDate: day10DateStr,
        minPrice: '30.00',
        maxPrice: '60.00',
      });
      expect(composed.status).toBe(200);
      expect(composed.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'JAZZ-05',
      ]);

      // Filter by price range alone
      const byPrice = await request(app).get('/api/events').query({
        minPrice: '20.00',
        maxPrice: '50.00',
      });
      expect(byPrice.status).toBe(200);
      expect(byPrice.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'JAZZ-05',
        'JAZZ-20',
      ]);

      // Filter by general search query q
      const byQ = await request(app).get('/api/events').query({ q: 'riverside' });
      expect(byQ.status).toBe(200);
      expect(byQ.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'JAZZ-20',
      ]);
    });

    it('rejects invalid query ranges and invalid calendar dates with 400', async () => {
      const badPriceRange = await request(app).get('/api/events').query({
        minPrice: '100.00',
        maxPrice: '50.00',
      });
      expect(badPriceRange.status).toBe(400);

      const badDateRange = await request(app).get('/api/events').query({
        startDate: '2027-05-10',
        endDate: '2027-05-01',
      });
      expect(badDateRange.status).toBe(400);

      const badCalendarDate = await request(app).get('/api/events').query({
        date: '2027-02-30',
      });
      expect(badCalendarDate.status).toBe(400);
    });
  });
});
