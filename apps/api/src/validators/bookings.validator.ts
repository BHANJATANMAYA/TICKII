import { z } from 'zod';

export const createBookingSchema = z.object({
  eventId: z.string().trim().min(1, 'eventId is required'),
  ticketCount: z
    .number()
    .int('ticketCount must be an integer')
    .positive('ticketCount must be at least 1'),
});
