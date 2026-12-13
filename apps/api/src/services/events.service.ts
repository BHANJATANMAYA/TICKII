import { Prisma, type Event } from '@prisma/client';
import { getPrisma } from '../db/prisma.js';
import { HttpError } from '../errors/http-error.js';

export interface SerializedEvent {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: Date;
  ticketPrice: Prisma.Decimal;
  totalSeats: number;
}

export interface UpdateEventInput {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  startsAt?: Date;
  ticketPrice?: Prisma.Decimal;
}

export interface ListUpcomingEventsFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  startsAtGte?: Date;
  startsAtLt?: Date;
  startsAtLte?: Date;
  minPrice?: Prisma.Decimal;
  maxPrice?: Prisma.Decimal;
}

export function serializeEvent(event: Event): SerializedEvent {
  return {
    id: event.id,
    eventCode: event.eventCode,
    name: event.name,
    venue: event.venue,
    category: event.category,
    startsAt: event.startsAt.toISOString(),
    ticketPrice: event.ticketPrice.toFixed(2),
    totalSeats: event.totalSeats,
    availableSeats: event.availableSeats,
    deletedAt: event.deletedAt ? event.deletedAt.toISOString() : null,
    createdAt: event.createdAt.toISOString(),
    updatedAt: event.updatedAt.toISOString(),
  };
}

async function assertUniqueEventCode(
  tx: Prisma.TransactionClient,
  eventCode: string,
  excludeId?: string,
): Promise<void> {
  const existing = await tx.event.findFirst({
    where: {
      eventCode: { equals: eventCode, mode: 'insensitive' },
      ...(excludeId ? { NOT: { id: excludeId } } : {}),
    },
    select: { id: true },
  });

  if (existing) {
    throw new HttpError(409, 'An event with this eventCode already exists');
  }
}

async function findActiveEventOrThrow(
  tx: Prisma.TransactionClient,
  id: string,
): Promise<Event> {
  const event = await tx.event.findFirst({
    where: { id, deletedAt: null },
  });
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }
  return event;
}

/** Create a new event with availableSeats initialized to totalSeats. */
export async function createEvent(input: CreateEventInput): Promise<SerializedEvent> {
  const prisma = getPrisma();

  try {
    const created = await prisma.$transaction(async (tx) => {
      await assertUniqueEventCode(tx, input.eventCode);
      return tx.event.create({
        data: {
          eventCode: input.eventCode,
          name: input.name,
          venue: input.venue,
          category: input.category,
          startsAt: input.startsAt,
          ticketPrice: input.ticketPrice,
          totalSeats: input.totalSeats,
          availableSeats: input.totalSeats,
        },
      });
    });

    return serializeEvent(created);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new HttpError(409, 'An event with this eventCode already exists');
    }
    throw err;
  }
}

/** Update mutable metadata of an active (non-deleted) event. */
export async function updateEvent(
  id: string,
  input: UpdateEventInput,
): Promise<SerializedEvent> {
  const prisma = getPrisma();

  try {
    const updated = await prisma.$transaction(async (tx) => {
      await findActiveEventOrThrow(tx, id);
      if (input.eventCode !== undefined) {
        await assertUniqueEventCode(tx, input.eventCode, id);
      }
      return tx.event.update({
        where: { id },
        data: {
          ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.venue !== undefined ? { venue: input.venue } : {}),
          ...(input.category !== undefined ? { category: input.category } : {}),
          ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
          ...(input.ticketPrice !== undefined ? { ticketPrice: input.ticketPrice } : {}),
        },
      });
    });

    return serializeEvent(updated);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
      throw new HttpError(409, 'An event with this eventCode already exists');
    }
    throw err;
  }
}

/** Soft-delete an active event while preserving the row for historical references. */
export async function softDeleteEvent(id: string): Promise<SerializedEvent> {
  const prisma = getPrisma();

  const deleted = await prisma.$transaction(async (tx) => {
    await findActiveEventOrThrow(tx, id);
    return tx.event.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  });

  return serializeEvent(deleted);
}

/** Atomically add seats to both totalSeats and availableSeats for an active event. */
export async function addEventSeats(
  id: string,
  additionalSeats: number,
): Promise<SerializedEvent> {
  const prisma = getPrisma();

  const updated = await prisma.$transaction(async (tx) => {
    await findActiveEventOrThrow(tx, id);
    return tx.event.update({
      where: { id },
      data: {
        totalSeats: { increment: additionalSeats },
        availableSeats: { increment: additionalSeats },
      },
    });
  });

  return serializeEvent(updated);
}

/** Retrieve a single active (non-deleted) event by ID. */
export async function getEventById(id: string): Promise<SerializedEvent> {
  const prisma = getPrisma();
  const event = await prisma.event.findFirst({
    where: { id, deletedAt: null },
  });
  if (!event) {
    throw new HttpError(404, 'Event not found');
  }
  return serializeEvent(event);
}

/** List upcoming, non-deleted events matching composable filters in deterministic order. */
export async function listUpcomingEvents(
  filters: ListUpcomingEventsFilters,
): Promise<SerializedEvent[]> {
  const prisma = getPrisma();
  const now = new Date();

  const andConditions: Prisma.EventWhereInput[] = [
    { deletedAt: null },
    { startsAt: { gt: now } },
  ];

  if (filters.q) {
    andConditions.push({
      OR: [
        { name: { contains: filters.q, mode: 'insensitive' } },
        { venue: { contains: filters.q, mode: 'insensitive' } },
        { category: { contains: filters.q, mode: 'insensitive' } },
        { eventCode: { contains: filters.q, mode: 'insensitive' } },
      ],
    });
  }

  if (filters.name) {
    andConditions.push({ name: { contains: filters.name, mode: 'insensitive' } });
  }
  if (filters.venue) {
    andConditions.push({ venue: { contains: filters.venue, mode: 'insensitive' } });
  }
  if (filters.category) {
    andConditions.push({ category: { contains: filters.category, mode: 'insensitive' } });
  }
  if (filters.startsAtGte) {
    andConditions.push({ startsAt: { gte: filters.startsAtGte } });
  }
  if (filters.startsAtLt) {
    andConditions.push({ startsAt: { lt: filters.startsAtLt } });
  }
  if (filters.startsAtLte) {
    andConditions.push({ startsAt: { lte: filters.startsAtLte } });
  }
  if (filters.minPrice !== undefined) {
    andConditions.push({ ticketPrice: { gte: filters.minPrice } });
  }
  if (filters.maxPrice !== undefined) {
    andConditions.push({ ticketPrice: { lte: filters.maxPrice } });
  }

  const events = await prisma.event.findMany({
    where: { AND: andConditions },
    orderBy: [{ startsAt: 'asc' }, { id: 'asc' }],
  });

  return events.map(serializeEvent);
}
