import { ArrowLeft, Calendar, CheckCircle2, MapPin, Tag, Users } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { createBookingRequest, fetchEventById } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { BookingItem, EventItem } from '../types/api';
import { formatDateTime, isEventStarted } from '../utils/dates';
import { calculateTotalPrice, formatCurrency } from '../utils/money';

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const { token, isAuthenticated } = useAuth();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [quantityText, setQuantityText] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<BookingItem | null>(null);

  const loadEvent = useCallback(async (isRefresh = false) => {
    if (!id) return;
    if (!isRefresh) {
      setLoading(true);
      setLoadError(null);
    }
    try {
      const data = await fetchEventById(id);
      setEvent(data.event);
    } catch (err) {
      if (!isRefresh) {
        setLoadError(err instanceof Error ? err.message : 'Unable to load event');
      }
    } finally {
      if (!isRefresh) {
        setLoading(false);
      }
    }
  }, [id]);

  useEffect(() => {
    void loadEvent(false);
  }, [loadEvent]);

  const parsedQty = /^\d+$/.test(quantityText.trim())
    ? Number.parseInt(quantityText.trim(), 10)
    : 0;

  async function handleBook(e: FormEvent) {
    e.preventDefault();
    if (!event || !token) return;

    setBookingError(null);
    setConfirmedBooking(null);

    if (!Number.isInteger(parsedQty) || parsedQty < 1) {
      setBookingError('Please enter a positive integer ticket quantity.');
      return;
    }

    if (parsedQty > event.availableSeats) {
      setBookingError(`Only ${event.availableSeats} seats are currently available.`);
      return;
    }

    setSubmitting(true);
    try {
      const res = await createBookingRequest(token, {
        eventId: event.id,
        ticketCount: parsedQty,
      });
      setConfirmedBooking(res.booking);
      setEvent((prev) =>
        prev
          ? { ...prev, availableSeats: Math.max(0, prev.availableSeats - parsedQty) }
          : prev,
      );
      await loadEvent(true);
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Could not complete booking');
      await loadEvent(true);
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return <div className="h-64 animate-pulse rounded-2xl bg-white p-6" aria-busy="true" />;
  }

  if (loadError || !event) {
    return (
      <div className="space-y-4 rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-800">
        <p className="text-sm font-medium">{loadError ?? 'Event not found'}</p>
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold underline">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to events
        </Link>
      </div>
    );
  }

  const started = isEventStarted(event.startsAt);
  const soldOut = event.availableSeats <= 0;
  const totalPreview =
    parsedQty > 0 ? formatCurrency(calculateTotalPrice(event.ticketPrice, parsedQty)) : '$0.00';

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to upcoming events</span>
      </Link>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-3 py-1 text-xs font-medium text-indigo-700">
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{event.category}</span>
            </span>
            <span className="font-mono text-xs text-slate-500">Code: {event.eventCode}</span>
          </div>

          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">{event.name}</h1>

          <dl className="grid gap-4 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
            <div className="flex items-start gap-2.5">
              <MapPin className="mt-0.5 h-4 w-4 text-indigo-600" aria-hidden="true" />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">Venue</dt>
                <dd className="font-medium text-slate-900">{event.venue}</dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Calendar className="mt-0.5 h-4 w-4 text-indigo-600" aria-hidden="true" />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Date & Time
                </dt>
                <dd className="font-medium text-slate-900">{formatDateTime(event.startsAt)}</dd>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <Users className="mt-0.5 h-4 w-4 text-indigo-600" aria-hidden="true" />
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  Seat Availability
                </dt>
                <dd className="font-medium text-slate-900">
                  {event.availableSeats} / {event.totalSeats} available
                </dd>
              </div>
            </div>

            <div>
              <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Ticket Price
              </dt>
              <dd className="text-lg font-bold text-slate-900">
                {formatCurrency(event.ticketPrice)}
              </dd>
            </div>
          </dl>
        </section>

        <aside className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Reserve Tickets</h2>

          {confirmedBooking && (
            <div
              role="status"
              className="mt-4 space-y-2 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
            >
              <div className="flex items-center gap-2 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />
                <span>Booking Confirmed!</span>
              </div>
              <p>
                Reserved {confirmedBooking.ticketCount} ticket(s) for{' '}
                {formatCurrency(confirmedBooking.totalPrice)}.
              </p>
              <Link
                to="/bookings"
                className="inline-block font-semibold text-emerald-800 underline"
              >
                View My Bookings
              </Link>
            </div>
          )}

          {started ? (
            <p className="mt-4 rounded-xl bg-amber-50 p-4 text-sm font-medium text-amber-800">
              This event has already started and can no longer be booked.
            </p>
          ) : soldOut ? (
            <p className="mt-4 rounded-xl bg-rose-50 p-4 text-sm font-medium text-rose-800">
              Sold Out — no seats are currently available for this event.
            </p>
          ) : !isAuthenticated ? (
            <div className="mt-4 space-y-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              <p>Sign in to reserve seats for this event.</p>
              <Link
                to="/login"
                state={{ from: location.pathname }}
                className="inline-flex w-full justify-center rounded-lg bg-indigo-600 px-4 py-2 font-medium text-white hover:bg-indigo-700"
              >
                Sign in to Book
              </Link>
            </div>
          ) : (
            <form onSubmit={handleBook} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="ticket-qty"
                  className="block text-sm font-medium text-slate-700"
                >
                  Ticket Quantity
                </label>
                <input
                  id="ticket-qty"
                  type="number"
                  min={1}
                  max={event.availableSeats}
                  step={1}
                  value={quantityText}
                  onChange={(e) => setQuantityText(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
                />
              </div>

              <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
                <span className="text-slate-600">Total</span>
                <span className="text-lg font-bold text-slate-900">{totalPreview}</span>
              </div>

              {bookingError && (
                <p role="alert" className="rounded-lg bg-rose-50 p-3 text-sm text-rose-700">
                  {bookingError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
              >
                {submitting ? 'Confirming...' : 'Confirm Booking'}
              </button>
            </form>
          )}
        </aside>
      </div>
    </div>
  );
}
