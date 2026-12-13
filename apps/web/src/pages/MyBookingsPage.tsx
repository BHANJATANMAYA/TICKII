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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Bookings</h1>
        <p className="mt-1 text-sm text-slate-600">
          Review your confirmed and cancelled ticket reservations.
        </p>
      </div>

      {actionError && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {actionError}
        </div>
      )}

      {loading && (
        <div className="space-y-3" aria-busy="true">
          {[1, 2].map((item) => (
            <div key={item} className="h-32 animate-pulse rounded-2xl bg-white p-5" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div role="alert" className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
          <span>{error}</span>
          <button
            type="button"
            onClick={() => void loadBookings()}
            className="rounded-lg bg-rose-700 px-4 py-1.5 font-medium text-white hover:bg-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && bookings.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <Ticket className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h2 className="mt-3 text-base font-semibold text-slate-900">No bookings yet</h2>
          <p className="mt-1 text-sm text-slate-600">
            Browse upcoming events to reserve your first tickets.
          </p>
          <Link
            to="/"
            className="mt-4 inline-flex rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
          >
            Explore Events
          </Link>
        </div>
      )}

      {!loading && !error && bookings.length > 0 && (
        <div className="space-y-4">
          {bookings.map((booking) => {
            const canCancel =
              booking.status === 'CONFIRMED' && !isEventStarted(booking.event.startsAt);

            return (
              <article
                key={booking.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
              >
                <div className="space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        booking.status === 'CONFIRMED'
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {booking.status}
                    </span>
                    <span className="font-mono text-xs text-slate-400">
                      {booking.event.eventCode}
                    </span>
                  </div>

                  <h2 className="text-lg font-semibold text-slate-900">
                    {booking.event.deletedAt ? (
                      <span>{booking.event.name} (Archived)</span>
                    ) : (
                      <Link to={`/events/${booking.event.id}`} className="hover:text-indigo-600">
                        {booking.event.name}
                      </Link>
                    )}
                  </h2>

                  <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-600">
                    <span className="inline-flex items-center gap-1.5">
                      <MapPin className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      {booking.event.venue}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
                      {formatDateTime(booking.event.startsAt)}
                    </span>
                  </div>

                  <p className="text-xs text-slate-500">
                    Booked on {formatDateTime(booking.bookedAt)}
                    {booking.cancelledAt
                      ? ` • Cancelled on ${formatDateTime(booking.cancelledAt)}`
                      : ''}
                  </p>
                </div>

                <div className="flex flex-col items-start gap-3 border-t border-slate-100 pt-3 sm:items-end sm:border-t-0 sm:pt-0">
                  <div className="sm:text-right">
                    <p className="text-sm font-medium text-slate-700">
                      {booking.ticketCount} × {formatCurrency(booking.unitPrice)}
                    </p>
                    <p className="text-lg font-bold text-slate-900">
                      {formatCurrency(booking.totalPrice)}
                    </p>
                  </div>

                  {canCancel && (
                    <button
                      type="button"
                      disabled={cancellingId === booking.id}
                      onClick={() => void handleCancel(booking.id)}
                      className="rounded-lg border border-rose-300 bg-white px-3.5 py-1.5 text-sm font-medium text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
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
