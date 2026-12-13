import { Router } from 'express';
import { z } from 'zod';
import { requireAuth } from '../middleware/auth.js';
import { createBooking, listUserBookings } from '../services/bookings.service.js';
import { asyncHandler } from '../utils/async-handler.js';

const createBookingSchema = z.object({
  eventId: z.string().trim().min(1, 'eventId is required'),
  ticketCount: z
    .number()
    .int('ticketCount must be an integer')
    .positive('ticketCount must be at least 1'),
});

export function createBookingsRouter(): Router {
  const router = Router();

  router.use(requireAuth);

  router.post(
    '/',
    asyncHandler(async (req, res) => {
      const payload = createBookingSchema.parse(req.body);
      const booking = await createBooking({
        userId: req.user!.sub,
        eventId: payload.eventId,
        ticketCount: payload.ticketCount,
      });
      res.status(201).json({ booking });
    }),
  );

  router.get(
    '/me',
    asyncHandler(async (req, res) => {
      const bookings = await listUserBookings(req.user!.sub);
      res.status(200).json({ bookings });
    }),
  );

  return router;
}
