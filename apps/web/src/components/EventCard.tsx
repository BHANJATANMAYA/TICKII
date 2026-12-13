import { ArrowUpRight, Calendar, MapPin } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventItem } from '../types/api';
import { getCategoryTheme } from '../utils/categoryStyles';
import { formatDateTime } from '../utils/dates';
import { formatCurrency } from '../utils/money';

export function EventCard({ event }: { event: EventItem }) {
  const soldOut = event.availableSeats <= 0;
  const theme = getCategoryTheme(event.category);
  const availabilityPct =
    event.totalSeats > 0
      ? Math.min(100, Math.max(0, Math.round((event.availableSeats / event.totalSeats) * 100)))
      : 0;
  const lowStock = !soldOut && availabilityPct <= 25;

  return (
    <article className="group flex flex-col justify-between overflow-hidden border border-zinc-200 bg-white transition-all duration-200 hover:border-zinc-950 hover:shadow-[0_12px_30px_rgba(0,0,0,0.06)]">
      <div className={`h-1 w-full ${theme.accentBar}`} />

      <div className="flex flex-1 flex-col justify-between p-6">
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-[0.08em] ${theme.badge}`}
            >
              {event.category}
            </span>
            <span className="font-mono text-[11px] font-medium tracking-wider text-zinc-400">
              {event.eventCode}
            </span>
          </div>

          <div>
            <h2 className="text-xl font-medium tracking-tight text-zinc-950 transition-colors group-hover:text-zinc-700">
              {event.name}
            </h2>
          </div>

          <dl className="space-y-2 text-sm text-zinc-600">
            <div className="flex items-center gap-2">
              <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
              <dd className="truncate">{event.venue}</dd>
            </div>
            <div className="flex items-center gap-2">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-zinc-400" aria-hidden="true" />
              <dd>{formatDateTime(event.startsAt)}</dd>
            </div>
          </dl>

          <div className="pt-1">
            <div className="h-1 w-full overflow-hidden bg-zinc-100">
              <div
                className={`h-full transition-all ${
                  soldOut ? 'bg-rose-500' : lowStock ? 'bg-amber-500' : 'bg-zinc-950'
                }`}
                style={{ width: `${soldOut ? 100 : Math.max(8, availabilityPct)}%` }}
              />
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between border-t border-zinc-200 pt-4">
          <div>
            <p className="text-xl font-semibold tracking-tight text-zinc-950">
              {formatCurrency(event.ticketPrice)}
            </p>
            <p
              className={`text-xs font-medium ${
                soldOut ? 'text-rose-600' : lowStock ? 'text-amber-700' : 'text-zinc-600'
              }`}
            >
              {soldOut ? 'Sold Out' : `${event.availableSeats} seats left`}
            </p>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-full border border-zinc-950 bg-zinc-950 px-4 py-2 text-xs font-medium uppercase tracking-[0.06em] text-white transition hover:bg-white hover:text-zinc-950"
          >
            <span>{soldOut ? 'View Details' : 'View & Book'}</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
