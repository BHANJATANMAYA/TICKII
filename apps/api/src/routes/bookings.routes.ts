import { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { cancelBooking, createBooking, listUserBookings } from '../services/bookings.service.js';
import { asyncHandler } from '../utils/async-handler.js';
import { createBookingSchema } from '../validators/bookings.validator.js';
import { requireParamId } from '../validators/params.js';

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

  router.post(
    '/:id/cancel',
    asyncHandler(async (req, res) => {
      const booking = await cancelBooking(
        requireParamId(req.params.id, 'booking'),
        req.user!.sub,
      );
      res.status(200).json({ booking });
    }),
  );

  return router;
}
