import { Router } from 'express';
import { HttpError } from '../errors/http-error.js';
import { requireAuth, requireRole } from '../middleware/auth.js';
import {
  addEventSeats,
  createEvent,
  getEventById,
  listUpcomingEvents,
  softDeleteEvent,
  updateEvent,
} from '../services/events.service.js';
import { asyncHandler } from '../utils/async-handler.js';
import {
  addSeatsSchema,
  createEventSchema,
  parseEventFilters,
  requireParamId,
  updateEventSchema,
} from '../validators/events.validator.js';

export function createEventsRouter(): Router {
  const router = Router();

  router.get(
    '/',
    asyncHandler(async (req, res) => {
      const filters = parseEventFilters(req.query as Record<string, unknown>);
      const events = await listUpcomingEvents(filters);
      res.status(200).json({ events });
    }),
  );

  router.get(
    '/:id',
    asyncHandler(async (req, res) => {
      const event = await getEventById(requireParamId(req.params.id, 'event'));
      res.status(200).json({ event });
    }),
  );

  router.post(
    '/',
    requireAuth,
    requireRole('ADMIN'),
    asyncHandler(async (req, res) => {
      const payload = createEventSchema.parse(req.body);
      const event = await createEvent(payload);
      res.status(201).json({ event });
    }),
  );

  router.patch(
    '/:id',
    requireAuth,
    requireRole('ADMIN'),
    asyncHandler(async (req, res) => {
      if (
        req.body &&
        typeof req.body === 'object' &&
        ('totalSeats' in req.body || 'availableSeats' in req.body)
      ) {
        throw new HttpError(
          400,
          'Seats cannot be modified directly; use POST /api/events/:id/seats',
        );
      }

      const payload = updateEventSchema.parse(req.body);
      if (Object.keys(payload).length === 0) {
        throw new HttpError(400, 'At least one updatable field is required');
      }

      const event = await updateEvent(requireParamId(req.params.id, 'event'), payload);
      res.status(200).json({ event });
    }),
  );

  router.delete(
    '/:id',
    requireAuth,
    requireRole('ADMIN'),
    asyncHandler(async (req, res) => {
      const event = await softDeleteEvent(requireParamId(req.params.id, 'event'));
      res.status(200).json({ event });
    }),
  );

  router.post(
    '/:id/seats',
    requireAuth,
    requireRole('ADMIN'),
    asyncHandler(async (req, res) => {
      const { additionalSeats } = addSeatsSchema.parse(req.body);
      const event = await addEventSeats(requireParamId(req.params.id, 'event'), additionalSeats);
      res.status(200).json({ event });
    }),
  );

  return router;
}
