import {
  ArrowLeft,
  Calendar,
  CheckCircle2,
  MapPin,
  Minus,
  Plus,
  Ticket,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { createBookingRequest, fetchEventById } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { BookingItem, EventItem } from '../types/api';
import { getCategoryTheme } from '../utils/categoryStyles';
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

  const loadEvent = useCallback(
    async (isRefresh = false) => {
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
    },
    [id],
  );

  useEffect(() => {
    void loadEvent(false);
  }, [loadEvent]);

  const parsedQty = /^\d+$/.test(quantityText.trim())
    ? Number.parseInt(quantityText.trim(), 10)
    : 0;

  function stepQuantity(delta: number) {
    if (!event) return;
    const base = parsedQty > 0 ? parsedQty : 1;
    const next = Math.min(Math.max(1, base + delta), Math.max(1, event.availableSeats));
    setQuantityText(String(next));
  }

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
    return (
      <div
        className="h-72 animate-pulse border border-zinc-200 bg-white p-6"
        aria-busy="true"
      />
    );
  }

  if (loadError || !event) {
    return (
      <div className="space-y-4 border border-rose-200 bg-rose-50 p-6 text-rose-800">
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
  const theme = getCategoryTheme(event.category);
  const availabilityPct =
    event.totalSeats > 0
      ? Math.min(100, Math.max(0, Math.round((event.availableSeats / event.totalSeats) * 100)))
      : 0;
  const totalPreview =
    parsedQty > 0 ? formatCurrency(calculateTotalPrice(event.ticketPrice, parsedQty)) : '$0.00';

  return (
    <div className="space-y-6">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.08em] text-zinc-500 transition hover:text-zinc-950"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to upcoming events</span>
      </Link>

      <div className="grid gap-6 lg:grid-cols-3 lg:items-start">
        <section className="overflow-hidden border border-zinc-200 bg-white lg:col-span-2">
          <div className={`bg-gradient-to-br ${theme.heroGlow} px-6 py-8 text-white sm:px-8`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-medium uppercase tracking-[0.1em] text-white">
                {event.category}
              </span>
              <span className="font-mono text-xs text-zinc-300">Code: {event.eventCode}</span>
            </div>

            <h1 className="mt-5 text-3xl font-medium tracking-tight sm:text-4xl">
              {event.name}
            </h1>
          </div>

          <div className="p-6 sm:p-8">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              <div className="flex items-start gap-3 border border-zinc-200 bg-zinc-50/60 p-4">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
                <div>
                  <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                    Venue
                  </dt>
                  <dd className="mt-1 font-medium text-zinc-950">{event.venue}</dd>
                </div>
              </div>

              <div className="flex items-start gap-3 border border-zinc-200 bg-zinc-50/60 p-4">
                <Calendar className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
                <div>
                  <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                    Date &amp; Time
                  </dt>
                  <dd className="mt-1 font-medium text-zinc-950">
                    {formatDateTime(event.startsAt)}
                  </dd>
                </div>
              </div>

              <div className="flex items-start gap-3 border border-zinc-200 bg-zinc-50/60 p-4">
                <Users className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
                <div className="flex-1">
                  <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                    Seat Availability
                  </dt>
                  <dd className="mt-1 font-medium text-zinc-950">
                    {event.availableSeats} / {event.totalSeats} available
                  </dd>
                  <div className="mt-2 h-1 w-full overflow-hidden bg-zinc-200">
                    <div
                      className={`h-full ${soldOut ? 'bg-rose-500' : 'bg-zinc-950'}`}
                      style={{ width: `${soldOut ? 100 : Math.max(6, availabilityPct)}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-3 border border-zinc-200 bg-zinc-50/60 p-4">
                <Ticket className="mt-0.5 h-4 w-4 shrink-0 text-zinc-500" aria-hidden="true" />
                <div>
                  <dt className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] text-zinc-400">
                    Ticket Price
                  </dt>
                  <dd className="mt-1 text-xl font-semibold text-zinc-950">
                    {formatCurrency(event.ticketPrice)}
                  </dd>
                </div>
              </div>
            </dl>
          </div>
        </section>

        <aside className="border border-zinc-200 bg-white p-6 lg:sticky lg:top-24">
          <div className="flex items-center justify-between border-b border-zinc-200 pb-4">
            <h2 className="text-base font-medium uppercase tracking-[0.06em] text-zinc-950">
              Reserve Tickets
            </h2>
            <span className="font-mono text-xs font-semibold text-zinc-700">
              {formatCurrency(event.ticketPrice)} / ea
            </span>
          </div>

          {confirmedBooking && (
            <div
              role="status"
              className="mt-4 space-y-2 border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"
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
            <p className="mt-4 border border-amber-200 bg-amber-50 p-4 text-sm font-medium text-amber-800">
              This event has already started and can no longer be booked.
            </p>
          ) : soldOut ? (
            <p className="mt-4 border border-rose-200 bg-rose-50 p-4 text-sm font-medium text-rose-800">
              Sold Out — no seats are currently available for this event.
            </p>
          ) : !isAuthenticated ? (
            <div className="mt-4 space-y-3 border border-zinc-200 bg-zinc-50 p-4 text-sm text-zinc-700">
              <p>Sign in to reserve seats for this event.</p>
              <Link
                to="/login"
                state={{ from: location.pathname }}
                className="inline-flex w-full justify-center rounded-full border border-zinc-950 bg-zinc-950 px-4 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-white transition hover:bg-zinc-800"
              >
                Sign in to Book
              </Link>
            </div>
          ) : (
            <form onSubmit={handleBook} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="ticket-qty"
                  className="block text-xs font-medium uppercase tracking-[0.08em] text-zinc-600"
                >
                  Ticket Quantity
                </label>
                <div className="mt-2 flex items-center gap-2">
                  <button
                    type="button"
                    aria-label="Decrease seats"
                    onClick={() => stepQuantity(-1)}
                    disabled={parsedQty <= 1}
                    className="flex h-10 w-10 shrink-0 items-center justify-center border border-zinc-200 bg-zinc-50 text-zinc-800 transition hover:border-zinc-950 disabled:opacity-40"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <input
                    id="ticket-qty"
                    type="number"
                    min={1}
                    max={event.availableSeats}
                    step={1}
                    value={quantityText}
                    onChange={(e) => setQuantityText(e.target.value)}
                    className="h-10 w-full border border-zinc-200 bg-zinc-50/70 px-3 text-center text-sm font-semibold text-zinc-950 focus:border-zinc-950 focus:bg-white focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Increase seats"
                    onClick={() => stepQuantity(1)}
                    disabled={parsedQty >= event.availableSeats}
                    className="flex h-10 w-10 shrink-0 items-center justify-center border border-zinc-200 bg-zinc-50 text-zinc-800 transition hover:border-zinc-950 disabled:opacity-40"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5 border border-zinc-200 bg-zinc-50 px-4 py-3 text-sm">
                <div className="flex items-center justify-between text-xs text-zinc-500">
                  <span>
                    {parsedQty > 0 ? parsedQty : 0} × {formatCurrency(event.ticketPrice)}
                  </span>
                  <span>Instant pass</span>
                </div>
                <div className="flex items-center justify-between border-t border-zinc-200 pt-2">
                  <span className="font-medium text-zinc-700">Total</span>
                  <span className="text-xl font-semibold text-zinc-950">{totalPreview}</span>
                </div>
              </div>

              {bookingError && (
                <p role="alert" className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  {bookingError}
                </p>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-full border border-zinc-950 bg-zinc-950 px-4 py-3 text-xs font-medium uppercase tracking-[0.08em] text-white transition hover:bg-zinc-800 disabled:opacity-60"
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
