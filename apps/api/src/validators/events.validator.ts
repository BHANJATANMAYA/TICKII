import { z } from 'zod';
import { HttpError } from '../errors/http-error.js';
import type { ListUpcomingEventsFilters } from '../services/events.service.js';
import { parseDecimalPrice } from '../utils/money.js';

const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

const decimalPriceSchema = z.unknown().transform((val, ctx) => {
  try {
    return parseDecimalPrice(val, 'ticketPrice');
  } catch (err) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: err instanceof Error ? err.message : 'Invalid ticketPrice',
    });
    return z.NEVER;
  }
});

const isoDateTimeSchema = z
  .string()
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: 'startsAt must be a valid ISO date/time',
  })
  .transform((value) => new Date(value));

export const createEventSchema = z.object({
  eventCode: z.string().trim().min(1, 'eventCode is required').max(64),
  name: z.string().trim().min(1, 'name is required').max(150),
  venue: z.string().trim().min(1, 'venue is required').max(150),
  category: z.string().trim().min(1, 'category is required').max(80),
  startsAt: isoDateTimeSchema,
  ticketPrice: decimalPriceSchema,
  totalSeats: z.number().int('totalSeats must be an integer').positive('totalSeats must be positive'),
});

export const updateEventSchema = z
  .object({
    eventCode: z.string().trim().min(1).max(64).optional(),
    name: z.string().trim().min(1).max(150).optional(),
    venue: z.string().trim().min(1).max(150).optional(),
    category: z.string().trim().min(1).max(80).optional(),
    startsAt: isoDateTimeSchema.optional(),
    ticketPrice: decimalPriceSchema.optional(),
  })
  .strict();

export const addSeatsSchema = z.object({
  additionalSeats: z
    .number()
    .int('additionalSeats must be an integer')
    .positive('additionalSeats must be positive'),
});

function parseQueryString(val: unknown): string | undefined {
  if (typeof val !== 'string') return undefined;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function parseStrictUtcDateOnly(raw: string, suffix: string, fieldName: string): Date {
  const parsed = new Date(`${raw}${suffix}`);
  if (Number.isNaN(parsed.getTime()) || !parsed.toISOString().startsWith(raw)) {
    throw new HttpError(400, `${fieldName} is not a valid calendar date`);
  }
  return parsed;
}

function parseBoundaryDate(raw: string, bound: 'start' | 'end', fieldName: string): Date {
  if (DATE_ONLY_PATTERN.test(raw)) {
    const suffix = bound === 'start' ? 'T00:00:00.000Z' : 'T23:59:59.999Z';
    return parseStrictUtcDateOnly(raw, suffix, fieldName);
  }
  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) {
    throw new HttpError(400, `${fieldName} must be a valid ISO date`);
  }
  return parsed;
}

export function requireEventId(raw: string | string[] | undefined): string {
  if (typeof raw !== 'string' || raw.trim().length === 0) {
    throw new HttpError(400, 'Valid event id is required');
  }
  return raw;
}

export function parseEventFilters(query: Record<string, unknown>): ListUpcomingEventsFilters {
  const filters: ListUpcomingEventsFilters = {
    q: parseQueryString(query.q),
    name: parseQueryString(query.name),
    venue: parseQueryString(query.venue),
    category: parseQueryString(query.category),
  };

  const dateStr = parseQueryString(query.date);
  if (dateStr) {
    if (!DATE_ONLY_PATTERN.test(dateStr)) {
      throw new HttpError(400, 'date must be in YYYY-MM-DD format');
    }
    const dayStart = parseStrictUtcDateOnly(dateStr, 'T00:00:00.000Z', 'date');
    const nextDay = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);
    filters.startsAtGte = dayStart;
    filters.startsAtLt = nextDay;
  }

  const startDateStr = parseQueryString(query.startDate);
  const endDateStr = parseQueryString(query.endDate);
  const rangeStart = startDateStr
    ? parseBoundaryDate(startDateStr, 'start', 'startDate')
    : undefined;
  const rangeEnd = endDateStr ? parseBoundaryDate(endDateStr, 'end', 'endDate') : undefined;

  if (rangeStart && rangeEnd && rangeStart > rangeEnd) {
    throw new HttpError(400, 'startDate must be before or equal to endDate');
  }
  if (rangeStart) {
    filters.startsAtGte =
      filters.startsAtGte && filters.startsAtGte > rangeStart ? filters.startsAtGte : rangeStart;
  }
  if (rangeEnd) {
    filters.startsAtLte = rangeEnd;
  }

  const minPriceStr = parseQueryString(query.minPrice);
  const maxPriceStr = parseQueryString(query.maxPrice);

  try {
    if (minPriceStr !== undefined) {
      filters.minPrice = parseDecimalPrice(minPriceStr, 'minPrice');
    }
    if (maxPriceStr !== undefined) {
      filters.maxPrice = parseDecimalPrice(maxPriceStr, 'maxPrice');
    }
  } catch (err) {
    throw new HttpError(400, err instanceof Error ? err.message : 'Invalid price filter');
  }

  if (filters.minPrice && filters.maxPrice && filters.minPrice.greaterThan(filters.maxPrice)) {
    throw new HttpError(400, 'minPrice must be less than or equal to maxPrice');
  }

  return filters;
}
