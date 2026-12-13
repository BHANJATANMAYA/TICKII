import { Calendar, MapPin, Tag } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { EventItem } from '../types/api';
import { formatDateTime } from '../utils/dates';
import { formatCurrency } from '../utils/money';

export function EventCard({ event }: { event: EventItem }) {
  const soldOut = event.availableSeats <= 0;

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-indigo-200 hover:shadow-md">
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700">
            <Tag className="h-3 w-3" aria-hidden="true" />
            <span>{event.category}</span>
          </span>
          <span className="font-mono text-xs text-slate-400">{event.eventCode}</span>
        </div>

        <div>
          <h2 className="text-lg font-semibold text-slate-900">{event.name}</h2>
        </div>

        <dl className="space-y-1.5 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <MapPin className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd>{event.venue}</dd>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 shrink-0 text-slate-400" aria-hidden="true" />
            <dd>{formatDateTime(event.startsAt)}</dd>
          </div>
        </dl>
      </div>

      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
        <div>
          <p className="text-lg font-bold text-slate-900">{formatCurrency(event.ticketPrice)}</p>
          <p
            className={`text-xs font-medium ${
              soldOut ? 'text-rose-600' : 'text-emerald-700'
            }`}
          >
            {soldOut ? 'Sold Out' : `${event.availableSeats} seats left`}
          </p>
        </div>

        <Link
          to={`/events/${event.id}`}
          className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-600"
        >
          {soldOut ? 'View Details' : 'View & Book'}
        </Link>
      </div>
    </article>
  );
}
