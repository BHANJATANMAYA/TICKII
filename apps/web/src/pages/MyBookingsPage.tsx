import { Calendar, MapPin, Ticket } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { cancelBookingRequest, fetchMyBookings } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { BookingItem } from '../types/api';
import { formatDateTime, isEventStarted } from '../utils/dates';
import { formatCurrency } from '../utils/money';

export function MyBookingsPage() {
  const { token, isAuthenticated } = useAuth();
  const [bookings, setBookings] = useState<BookingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const loadBookings = useCallback(async () => {
    if (!token) return;
    setLoading(true);
    setError(null);
    try {
      const data = await fetchMyBookings(token);
      setBookings(data.bookings);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your bookings');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (isAuthenticated && token) {
      void loadBookings();
    }
  }, [isAuthenticated, token, loadBookings]);

  if (!isAuthenticated || !token) {
    return <Navigate to="/login" state={{ from: '/bookings' }} replace />;
  }

  async function handleCancel(bookingId: string) {
    if (!token) return;
    setActionError(null);
    setCancellingId(bookingId);
    try {
      await cancelBookingRequest(token, bookingId);
      await loadBookings();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to cancel booking');
    } finally {
      setCancellingId(null);
    }
  }

  const confirmedCount = bookings.filter((b) => b.status === 'CONFIRMED').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
            PASS ARCHIVE
          </p>
          <h1 className="mt-1 text-3xl font-medium uppercase tracking-[0.03em] text-zinc-950">
            My Bookings
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Review your confirmed and cancelled ticket reservations.
          </p>
        </div>

        {!loading && !error && bookings.length > 0 && (
          <div className="flex items-center gap-2 self-start text-xs font-medium uppercase tracking-wider sm:self-auto">
            <span className="rounded-full bg-zinc-950 px-3 py-1 text-white">
              {confirmedCount} Active
            </span>
            <span className="rounded-full border border-zinc-300 bg-white px-3 py-1 text-zinc-700">
              {bookings.length} Total
            </span>
          </div>
        )}
      </div>

      {actionError && (
        <div
          role="alert"
          className="border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          {actionError}
        </div>
      )}

      {loading && (
        <div className="space-y-3" aria-busy="true">
          {[1, 2].map((item) => (
            <div
              key={item}
              className="h-32 animate-pulse border border-zinc-200 bg-white p-5"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="flex items-center justify-between border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800"
        >
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadBookings()}
            className="rounded-full bg-rose-700 px-4 py-1.5 text-xs font-medium uppercase tracking-wider text-white hover:bg-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && bookings.length === 0 && (
        <div className="border border-dashed border-zinc-300 bg-zinc-50/50 p-12 text-center">
          <Ticket className="mx-auto h-8 w-8 text-zinc-300" aria-hidden="true" />
          <h2 className="mt-3 text-base font-medium uppercase tracking-wide text-zinc-950">
            No bookings yet
          </h2>
          <p className="mt-1 text-sm text-zinc-600">
            Browse upcoming events to reserve your first tickets.
          </p>
          <Link
            to="/"
            className="mt-5 inline-flex rounded-full bg-zinc-950 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-white transition hover:bg-zinc-800"
          >
            Explore Events
          </Link>
        </div>
      )}

      {!loading && !error && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const isConfirmed = booking.status === 'CONFIRMED';
            const canCancel = isConfirmed && !isEventStarted(booking.event.startsAt);

            return (
              <article
                key={booking.id}
                className="relative flex flex-col justify-between gap-4 overflow-hidden border border-zinc-200 bg-white p-5 transition hover:border-zinc-950 sm:flex-row sm:items-center sm:p-6"
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-y-0 left-0 w-1 ${
                    isConfirmed ? 'bg-zinc-950' : 'bg-zinc-300'
                  }`}
                />

                <div className="space-y-2 pl-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider ${
                        isConfirmed
                          ? 'bg-zinc-950 text-white'
                          : 'bg-zinc-100 text-zinc-500 ring-1 ring-inset ring-zinc-200'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="font-mono text-[11px] font-medium text-zinc-400">
                      {booking.event.eventCode}
                    </span>
                  </div>

                  <h2 className="text-xl font-medium text-zinc-950">
                    {booking.event.deletedAt ? (
                      <span>{booking.event.name} (Archived)</span>
                    ) : (
                      <Link
                        to={`/events/${booking.event.id}`}
                        className="transition hover:underline"
                      >
                        {booking.event.name}
                      </Link>
                    )}
                  </h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-zinc-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />
                      {formatDateTime(booking.event.startsAt)}
                    </span>
                  </div>

                  <p className="text-xs text-zinc-500">
                    Booked on {formatDateTime(booking.bookedAt)}
                    {booking.cancelledAt
                      ? ` • Cancelled on ${formatDateTime(booking.cancelledAt)}`
                      : ''}
                  </p>
                </div>

                <div className="flex flex-col items-start gap-3 border-t border-dashed border-zinc-200 pt-3 pl-2 sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="text-sm font-medium text-zinc-500">
                      {booking.ticketCount} × {formatCurrency(booking.unitPrice)}
                    </p>
                    <p className="text-xl font-semibold text-zinc-950">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => void handleCancel(booking.id)}
                      className="rounded-full border border-rose-300 bg-white px-4 py-1.5 text-xs font-medium uppercase tracking-[0.06em] text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                    >
                      {cancellingId === booking.id ? 'Cancelling...' : 'Cancel Booking'}
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
