import { ArrowDownRight, Search, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { fetchUpcomingEvents } from '../api/client';
import { EventCard } from '../components/EventCard';
import {
  EditorialColumnShowcase,
  type ShowcaseSection,
} from '@/components/ui/editorial-column-showcase';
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

const ADVANCED_FILTER_KEYS: Array<keyof EventSearchFilters> = [
  'name',
  'venue',
  'category',
  'date',
  'startDate',
  'endDate',
  'minPrice',
  'maxPrice',
];

const TICKII_SHOWCASE_SECTIONS: ShowcaseSection[] = [
  {
    id: 'Music',
    labelTop: 'LIVE',
    labelBottom: 'MUSIC',
    description:
      'Intimate jazz lounges, acoustic ensembles, and late-night hall sessions with verified seating and instant digital passes.',
    backgroundImage: '/images/showcase/music-bg.jpg',
    thumbnailImage: '/images/showcase/music-thumb.jpg',
    objectPosition: 'center center',
  },
  {
    id: 'Conference',
    labelTop: 'TECH',
    labelBottom: 'SUMMITS',
    description:
      'Keynotes, systems architecture tracks, and leadership forums built for seamless individual or team seat reservations.',
    backgroundImage: '/images/showcase/conference-bg.jpg',
    thumbnailImage: '/images/showcase/conference-thumb.jpg',
    objectPosition: 'center 52%',
  },
  {
    id: 'Workshop',
    labelTop: 'STUDIO',
    labelBottom: 'WORKSHOPS',
    description:
      'Small-capacity hands-on labs and creative intensives with real-time seat counters and transparent pricing down to the cent.',
    backgroundImage: '/images/showcase/workshop-bg.jpg',
    thumbnailImage: '/images/showcase/workshop-thumb.jpg',
    objectPosition: 'center center',
  },
  {
    id: 'Theater',
    labelTop: 'GRAND',
    labelBottom: 'THEATER',
    description:
      'Classical philharmonic galas, stage premieres, and historic auditorium evenings with flexible pre-event cancellation.',
    backgroundImage: '/images/showcase/theater-bg.jpg',
    thumbnailImage: '/images/showcase/theater-thumb.jpg',
    objectPosition: 'center 45%',
  },
];

const ARCHITECTURAL_PILLARS = [
  { index: '01', title: 'ATOMIC INVENTORY', detail: 'PostgreSQL locking prevents overselling' },
  { index: '02', title: 'EXACT PRICING', detail: 'Cent-accurate totals, zero hidden fees' },
  { index: '03', title: 'FLEXIBLE CANCEL', detail: 'Restore seats anytime pre-event' },
  { index: '04', title: 'INSTANT PASSES', detail: 'Confirmed bookings ready immediately' },
] as const;

export function EventsPage() {
  const [filters, setFilters] = useState<EventSearchFilters>(EMPTY_FILTERS);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [activeShowcaseId, setActiveShowcaseId] = useState<string | null>(null);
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
    setActiveShowcaseId(null);
    void loadEvents(EMPTY_FILTERS);
  }

  function filterByStage(category: string) {
    const nextFilters = { ...filters, category };
    setFilters(nextFilters);
    void loadEvents(nextFilters);
    document.getElementById('upcoming-events')?.scrollIntoView({ behavior: 'smooth' });
  }

  function handleShowcaseCta(activeSection: ShowcaseSection | null) {
    if (!activeSection) {
      const firstSection = TICKII_SHOWCASE_SECTIONS[0];
      if (firstSection) setActiveShowcaseId(firstSection.id);
      return;
    }
    filterByStage(activeSection.id);
  }

  function updateFilter<K extends keyof EventSearchFilters>(key: K, value: string) {
    setFilters((prev) => ({ ...prev, [key]: value }));
  }

  const activeAdvancedCount = ADVANCED_FILTER_KEYS.filter(
    (key) => Boolean(filters[key]?.trim()),
  ).length;

  return (
    <div className="space-y-12">
      {/* 1. Interactive 4-Column Architectural Showcase Hero */}
      <div>
        <EditorialColumnShowcase
          brandName="TICKII"
          brandLogo={
            <img
              src="/tickii.png"
              alt=""
              aria-hidden="true"
              className="shrink-0 rounded-lg object-cover ring-1 ring-black/15"
              style={{
                width: 'clamp(18px, 2.25cqw, 30px)',
                height: 'clamp(18px, 2.25cqw, 30px)',
              }}
            />
          }
          taglineTop="Curated Stages"
          taglineBottom="Verified Seating"
          headlineTop="LIVE EXPERIENCES"
          headlineBottom="RESERVED IN SECONDS"
          ctaLabel={
            activeShowcaseId ? `VIEW ${activeShowcaseId.toUpperCase()} SEATS` : 'EXPLORE STAGES'
          }
          scrollHintLabel="Explore next stage"
          sections={TICKII_SHOWCASE_SECTIONS}
          activeId={activeShowcaseId}
          onActiveChange={setActiveShowcaseId}
          onCtaClick={handleShowcaseCta}
          theme="light"
          className="border border-zinc-200"
        />

        {/* Structural 4-Column Index Bar aligned to showcase grid */}
        <div className="grid grid-cols-2 border-x border-b border-zinc-200 bg-zinc-50/70 lg:grid-cols-4">
          {ARCHITECTURAL_PILLARS.map((pillar, idx) => (
            <div
              key={pillar.index}
              className={`px-4 py-4 sm:px-6 ${
                idx < ARCHITECTURAL_PILLARS.length - 1 ? 'border-b border-r border-zinc-200 lg:border-b-0' : ''
              }`}
            >
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.16em] text-zinc-400">
                {pillar.index} &mdash; {pillar.title}
              </p>
              <p className="mt-1 text-xs text-zinc-600">{pillar.detail}</p>
            </div>
          ))}
        </div>

        {/* Stage Action Strip when a showcase column is expanded or filtered */}
        {(activeShowcaseId || filters.category) && (
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3 border border-zinc-200 bg-white px-4 py-3 text-xs">
            <div className="flex items-center gap-2 text-zinc-700">
              <span className="font-mono uppercase tracking-wider text-zinc-400">STAGE:</span>
              <span className="font-semibold uppercase tracking-wide text-zinc-950">
                {activeShowcaseId ?? filters.category}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {activeShowcaseId && (
                <button
                  type="button"
                  onClick={() => filterByStage(activeShowcaseId)}
                  className="inline-flex items-center gap-1 rounded-full bg-zinc-950 px-3.5 py-1.5 font-medium uppercase tracking-[0.06em] text-white transition hover:bg-zinc-800"
                >
                  <span>Filter {activeShowcaseId} Events</span>
                  <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 rounded-full border border-zinc-300 px-3 py-1.5 font-medium text-zinc-700 transition hover:border-zinc-950 hover:text-zinc-950"
              >
                <X className="h-3 w-3" aria-hidden="true" />
                <span>Reset View</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 2. Live Box Office & Search */}
      <section id="upcoming-events" className="scroll-mt-24 space-y-6">
        <div className="flex flex-col justify-between gap-3 border-b border-zinc-200 pb-4 sm:flex-row sm:items-end">
          <div>
            <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
              LIVE BOX OFFICE
            </p>
            <h1 className="mt-1 text-2xl font-medium uppercase tracking-[0.04em] text-zinc-950 sm:text-3xl">
              Discover Upcoming Events
            </h1>
          </div>
          {!loading && !error && (
            <p className="font-mono text-xs uppercase tracking-[0.1em] text-zinc-500">
              {events.length} {events.length === 1 ? 'EVENT' : 'EVENTS'} AVAILABLE
            </p>
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 border border-zinc-200 bg-white p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 sm:flex-row">
            <div className="relative flex-1">
              <label htmlFor="search-q" className="sr-only">
                Search events
              </label>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
                aria-hidden="true"
              />
              <input
                id="search-q"
                type="text"
                value={filters.q ?? ''}
                onChange={(e) => updateFilter('q', e.target.value)}
                placeholder="Search by event name, venue, category, or code..."
                className="w-full border border-zinc-200 bg-zinc-50/70 py-2.5 pl-10 pr-3.5 text-sm text-zinc-950 transition placeholder:text-zinc-400 focus:border-zinc-950 focus:bg-white focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setShowAdvanced((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-medium uppercase tracking-[0.06em] transition ${
                  showAdvanced || activeAdvancedCount > 0
                    ? 'border-zinc-950 bg-zinc-950 text-white'
                    : 'border-zinc-300 bg-white text-zinc-800 hover:border-zinc-950'
                }`}
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Filters</span>
                {activeAdvancedCount > 0 && (
                  <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-bold text-zinc-950">
                    {activeAdvancedCount}
                  </span>
                )}
              </button>
              <button
                type="submit"
                className="rounded-full border border-zinc-950 bg-zinc-950 px-5 py-2 text-xs font-medium uppercase tracking-[0.06em] text-white transition hover:bg-zinc-800"
              >
                Apply Filters
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="rounded-full border border-zinc-200 px-4 py-2 text-xs font-medium uppercase tracking-[0.06em] text-zinc-600 transition hover:border-zinc-950 hover:text-zinc-950"
              >
                Clear
              </button>
            </div>
          </div>

          {showAdvanced && (
            <div className="grid gap-3 border-t border-zinc-200 pt-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label htmlFor="filter-name" className="block text-xs font-medium text-zinc-600">
                  Event Name
                </label>
                <input
                  id="filter-name"
                  type="text"
                  value={filters.name ?? ''}
                  onChange={(e) => updateFilter('name', e.target.value)}
                  className="mt-1 w-full border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="filter-venue" className="block text-xs font-medium text-zinc-600">
                  Venue
                </label>
                <input
                  id="filter-venue"
                  type="text"
                  value={filters.venue ?? ''}
                  onChange={(e) => updateFilter('venue', e.target.value)}
                  className="mt-1 w-full border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-category"
                  className="block text-xs font-medium text-zinc-600"
                >
                  Category
                </label>
                <input
                  id="filter-category"
                  type="text"
                  value={filters.category ?? ''}
                  onChange={(e) => updateFilter('category', e.target.value)}
                  className="mt-1 w-full border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="filter-date" className="block text-xs font-medium text-zinc-600">
                  Exact Date
                </label>
                <input
                  id="filter-date"
                  type="date"
                  value={filters.date ?? ''}
                  onChange={(e) => updateFilter('date', e.target.value)}
                  className="mt-1 w-full border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-start-date"
                  className="block text-xs font-medium text-zinc-600"
                >
                  Start Date
                </label>
                <input
                  id="filter-start-date"
                  type="date"
                  value={filters.startDate ?? ''}
                  onChange={(e) => updateFilter('startDate', e.target.value)}
                  className="mt-1 w-full border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-end-date"
                  className="block text-xs font-medium text-zinc-600"
                >
                  End Date
                </label>
                <input
                  id="filter-end-date"
                  type="date"
                  value={filters.endDate ?? ''}
                  onChange={(e) => updateFilter('endDate', e.target.value)}
                  className="mt-1 w-full border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-min-price"
                  className="block text-xs font-medium text-zinc-600"
                >
                  Min Price ($)
                </label>
                <input
                  id="filter-min-price"
                  type="text"
                  inputMode="decimal"
                  placeholder="0.00"
                  value={filters.minPrice ?? ''}
                  onChange={(e) => updateFilter('minPrice', e.target.value)}
                  className="mt-1 w-full border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="filter-max-price"
                  className="block text-xs font-medium text-zinc-600"
                >
                  Max Price ($)
                </label>
                <input
                  id="filter-max-price"
                  type="text"
                  inputMode="decimal"
                  placeholder="500.00"
                  value={filters.maxPrice ?? ''}
                  onChange={(e) => updateFilter('maxPrice', e.target.value)}
                  className="mt-1 w-full border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                />
              </div>
            </div>
          )}
        </form>

        {loading && (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="flex h-60 animate-pulse flex-col justify-between border border-zinc-200 bg-white p-6"
              >
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <div className="h-5 w-20 rounded-full bg-zinc-100" />
                    <div className="h-5 w-16 bg-zinc-100" />
                  </div>
                  <div className="h-6 w-3/4 bg-zinc-200" />
                  <div className="h-4 w-1/2 bg-zinc-100" />
                  <div className="h-4 w-2/3 bg-zinc-100" />
                </div>
                <div className="flex items-center justify-between border-t border-zinc-100 pt-4">
                  <div className="h-6 w-20 bg-zinc-200" />
                  <div className="h-9 w-28 rounded-full bg-zinc-200" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <div
            role="alert"
            className="flex flex-col items-start justify-between gap-3 border border-rose-200 bg-rose-50 p-5 text-rose-800 sm:flex-row sm:items-center"
          >
            <p className="text-sm font-medium">{error}</p>
            <button
              type="button"
              onClick={() => void loadEvents(filters)}
              className="rounded-full bg-rose-700 px-4 py-2 text-xs font-medium uppercase tracking-wider text-white transition hover:bg-rose-800"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && events.length === 0 && (
          <div className="border border-dashed border-zinc-300 bg-zinc-50/50 p-12 text-center">
            <Search className="mx-auto h-7 w-7 text-zinc-300" aria-hidden="true" />
            <h2 className="mt-3 text-base font-medium uppercase tracking-wide text-zinc-950">
              No upcoming events found
            </h2>
            <p className="mt-1 text-sm text-zinc-500">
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
      </section>
    </div>
  );
}
