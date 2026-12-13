import { Prisma, type Booking, type BookingStatus } from '@prisma/client';
import { getPrisma } from '../db/prisma.js';
import { HttpError } from '../errors/http-error.js';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  deletedAt: string | null;
}

export interface SerializedBooking {
  id: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  unitPrice: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: BookingEventSummary;
}

export interface CreateBookingInput {
  userId: string;
  eventId: string;
  ticketCount: number;
}

type BookingWithEvent = Booking & {
  event: {
    id: string;
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    startsAt: Date;
    deletedAt: Date | null;
  };
};

const bookingEventSelect = {
  id: true,
  eventCode: true,
  name: true,
  venue: true,
  category: true,
  startsAt: true,
  deletedAt: true,
} as const;

export function serializeBooking(booking: BookingWithEvent): SerializedBooking {
  return {
    id: booking.id,
    userId: booking.userId,
    eventId: booking.eventId,
    ticketCount: booking.ticketCount,
    unitPrice: booking.unitPrice.toFixed(2),
    totalPrice: booking.totalPrice.toFixed(2),
    status: booking.status,
    bookedAt: booking.bookedAt.toISOString(),
    cancelledAt: booking.cancelledAt ? booking.cancelledAt.toISOString() : null,
    event: {
      id: booking.event.id,
      eventCode: booking.event.eventCode,
      name: booking.event.name,
      venue: booking.event.venue,
      category: booking.event.category,
      startsAt: booking.event.startsAt.toISOString(),
      deletedAt: booking.event.deletedAt ? booking.event.deletedAt.toISOString() : null,
    },
  };
}

/**
 * Atomically decrement availableSeats and persist a CONFIRMED booking with a price snapshot.
 */
export async function createBooking(input: CreateBookingInput): Promise<SerializedBooking> {
  const prisma = getPrisma();
  const now = new Date();

  try {
    const created = await prisma.$transaction(async (tx) => {
      // Conditional UPDATE acquires a row lock in PostgreSQL and re-checks seat availability.
      const decremented = await tx.event.updateMany({
        where: {
          id: input.eventId,
          deletedAt: null,
          startsAt: { gt: now },
          availableSeats: { gte: input.ticketCount },
        },
        data: {
          availableSeats: { decrement: input.ticketCount },
        },
      });

      if (decremented.count === 0) {
        const event = await tx.event.findUnique({
          where: { id: input.eventId },
          select: { id: true, deletedAt: true, startsAt: true, availableSeats: true },
        });

        if (!event || event.deletedAt !== null) {
          throw new HttpError(404, 'Event not found');
        }
        if (event.startsAt <= now) {
          throw new HttpError(400, 'Cannot book a past or already started event');
        }
        throw new HttpError(409, 'Not enough seats available');
      }

      const event = await tx.event.findUniqueOrThrow({
        where: { id: input.eventId },
        select: { ticketPrice: true },
      });

      const unitPrice = event.ticketPrice;
      const totalPrice = unitPrice.mul(input.ticketCount);

      return tx.booking.create({
        data: {
          userId: input.userId,
          eventId: input.eventId,
          ticketCount: input.ticketCount,
          unitPrice,
          totalPrice,
          status: 'CONFIRMED',
        },
        include: {
          event: {
            select: bookingEventSelect,
          },
        },
      });
    });

    return serializeBooking(created);
  } catch (err) {
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2003') {
      throw new HttpError(401, 'Authenticated user no longer exists');
    }
    throw err;
  }
}

/** Return all bookings owned by the authenticated user, newest first. */
export async function listUserBookings(userId: string): Promise<SerializedBooking[]> {
  const prisma = getPrisma();
  const bookings = await prisma.booking.findMany({
    where: { userId },
    include: {
      event: {
        select: bookingEventSelect,
      },
    },
    orderBy: [{ bookedAt: 'desc' }, { id: 'desc' }],
  });

  return bookings.map(serializeBooking);
}
