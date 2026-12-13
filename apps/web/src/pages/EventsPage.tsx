import { Search, SlidersHorizontal } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { fetchUpcomingEvents } from '../api/client';
import { EventCard } from '../components/EventCard';
import type { EventItem, EventSearchFilters } from '../types/api';

const EMPTY_FILTERS: EventSearchFilters = {
  q: '',
  name: '',
  venue: '',
  category: '',
  date: '',
  startDate: '',
  endDate: '',
  minPrice: '',
  maxPrice: '',
};

export function EventsPage() {
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadEvents = useCallback(async (activeFilters: EventSearchFilters) => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUpcomingEvents(activeFilters);
      setEvents(data.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load upcoming events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvents(EMPTY_FILTERS);
  }, [loadEvents]);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    void loadEvents(filters);
  }

  function handleReset() {
    setFilters(EMPTY_FILTERS);
    void loadEvents(EMPTY_FILTERS);
  }

  function updateFilter<K extends keyof EventSearchFilters>(key: K, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-gradient-to-r from-indigo-700 via-indigo-600 to-violet-600 px-6 py-8 text-white shadow-sm">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">
          Discover Upcoming Events
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-indigo-100 sm:text-base">
          Browse live concerts, tech summits, workshops, and theater shows. Reserve verified seats
          instantly with transparent pricing.
        </p>
      </section>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5"
      >
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="search-q" className="sr-only">
              Search events
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="search-q"
              type="text"
              value={filters.q ?? ''}
              onChange={(e) => updateFilter('q', e.target.value)}
              placeholder="Search by event name, venue, category, or code..."
              className="w-full rounded-lg border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200"
            />
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShowAdvanced((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
              <span>Filters</span>
            </button>
            <button
              type="submit"
              className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              Apply Filters
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
            >
              Clear
            </button>
          </div>
        </div>

        {showAdvanced && (
          <div className="grid gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label htmlFor="filter-name" className="block text-xs font-medium text-slate-600">
                Event Name
              </label>
              <input
                id="filter-name"
                type="text"
                value={filters.name ?? ''}
                onChange={(e) => updateFilter('name', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="filter-venue" className="block text-xs font-medium text-slate-600">
                Venue
              </label>
              <input
                id="filter-venue"
                type="text"
                value={filters.venue ?? ''}
                onChange={(e) => updateFilter('venue', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="filter-category" className="block text-xs font-medium text-slate-600">
                Category
              </label>
              <input
                id="filter-category"
                type="text"
                value={filters.category ?? ''}
                onChange={(e) => updateFilter('category', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="filter-date" className="block text-xs font-medium text-slate-600">
                Exact Date
              </label>
              <input
                id="filter-date"
                type="date"
                value={filters.date ?? ''}
                onChange={(e) => updateFilter('date', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="filter-start-date" className="block text-xs font-medium text-slate-600">
                Start Date
              </label>
              <input
                id="filter-start-date"
                type="date"
                value={filters.startDate ?? ''}
                onChange={(e) => updateFilter('startDate', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="filter-end-date" className="block text-xs font-medium text-slate-600">
                End Date
              </label>
              <input
                id="filter-end-date"
                type="date"
                value={filters.endDate ?? ''}
                onChange={(e) => updateFilter('endDate', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="filter-min-price" className="block text-xs font-medium text-slate-600">
                Min Price ($)
              </label>
              <input
                id="filter-min-price"
                type="text"
                inputMode="decimal"
                placeholder="0.00"
                value={filters.minPrice ?? ''}
                onChange={(e) => updateFilter('minPrice', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="filter-max-price" className="block text-xs font-medium text-slate-600">
                Max Price ($)
              </label>
              <input
                id="filter-max-price"
                type="text"
                inputMode="decimal"
                placeholder="500.00"
                value={filters.maxPrice ?? ''}
                onChange={(e) => updateFilter('maxPrice', e.target.value)}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
          </div>
        )}
      </form>

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
          {[1, 2, 3].map((item) => (
            <div
              key={item}
              className="h-52 animate-pulse rounded-2xl border border-slate-200 bg-white p-5"
            />
          ))}
        </div>
      )}

      {!loading && error && (
        <div
          role="alert"
          className="flex flex-col items-start justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-rose-800 sm:flex-row sm:items-center"
        >
          <p className="text-sm font-medium">{error}</p>
          <button
            type="button"
            onClick={() => void loadEvents(filters)}
            className="rounded-lg bg-rose-700 px-4 py-1.5 text-sm font-medium text-white hover:bg-rose-800"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && events.length === 0 && (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
          <h2 className="text-base font-semibold text-slate-900">No upcoming events found</h2>
          <p className="mt-1 text-sm text-slate-600">
            Try clearing or broadening your search filters.
          </p>
        </div>
      )}

      {!loading && !error && events.length > 0 && (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {events.map((event) => (
            <EventCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </div>
  );
}
