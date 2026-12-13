import { Pencil, Plus, ShieldAlert, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Navigate } from 'react-router-dom';
import {
  addAdminEventSeats,
  createAdminEvent,
  deleteAdminEvent,
  fetchUpcomingEvents,
  updateAdminEvent,
} from '../api/client';
import {
  EventMetadataFields,
  type EventMetadataFormState,
} from '../components/EventMetadataFields';
import { useAuth } from '../context/AuthContext';
import type { EventItem } from '../types/api';
import { getCategoryTheme } from '../utils/categoryStyles';
import { formatDateTime, toDateTimeLocalValue } from '../utils/dates';
import { formatCurrency } from '../utils/money';

interface CreateEventFormState extends EventMetadataFormState {
  totalSeats: string;
}

const INITIAL_CREATE_STATE: CreateEventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: '',
  startsAtLocal: '',
  ticketPrice: '',
  totalSeats: '100',
};

const INITIAL_EDIT_STATE: EventMetadataFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: '',
  startsAtLocal: '',
  ticketPrice: '',
};

export function AdminPage() {
  const { token, isAuthenticated, isAdmin } = useAuth();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [createForm, setCreateForm] = useState<CreateEventFormState>(INITIAL_CREATE_STATE);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<EventMetadataFormState>(INITIAL_EDIT_STATE);
  const [savingEdit, setSavingEdit] = useState(false);

  const [seatInputs, setSeatInputs] = useState<Record<string, string>>({});
  const [busyEventId, setBusyEventId] = useState<string | null>(null);

  const loadEvents = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchUpcomingEvents();
      setEvents(data.events);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated && isAdmin) {
      void loadEvents();
    }
  }, [isAuthenticated, isAdmin, loadEvents]);

  if (!isAuthenticated || !token) {
    return <Navigate to="/login" state={{ from: '/admin' }} replace />;
  }

  if (!isAdmin) {
    return (
      <div
        role="alert"
        className="mx-auto max-w-lg border border-rose-200 bg-rose-50 p-6 text-rose-900"
      >
        <div className="flex items-center gap-2 font-semibold">
          <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          <h1>Admin access required</h1>
        </div>
        <p className="mt-2 text-sm">
          This area is restricted to administrators. Regular user accounts cannot create or modify
          events.
        </p>
      </div>
    );
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    if (!token) return;
    setError(null);
    setFeedback(null);

    const parsedSeats = Number.parseInt(createForm.totalSeats, 10);
    if (!Number.isInteger(parsedSeats) || parsedSeats < 1) {
      setError('Total seats must be a positive integer.');
      return;
    }

    const parsedStart = new Date(createForm.startsAtLocal);
    if (Number.isNaN(parsedStart.getTime())) {
      setError('Please provide a valid start date and time.');
      return;
    }

    setCreating(true);
    try {
      const res = await createAdminEvent(token, {
        eventCode: createForm.eventCode.trim(),
        name: createForm.name.trim(),
        venue: createForm.venue.trim(),
        category: createForm.category.trim(),
        startsAt: parsedStart.toISOString(),
        ticketPrice: createForm.ticketPrice.trim(),
        totalSeats: parsedSeats,
      });
      setFeedback(`Created event ${res.event.eventCode}.`);
      setCreateForm(INITIAL_CREATE_STATE);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create event');
    } finally {
      setCreating(false);
    }
  }

  function startEdit(event: EventItem) {
    setEditingId(event.id);
    setEditForm({
      eventCode: event.eventCode,
      name: event.name,
      venue: event.venue,
      category: event.category,
      startsAtLocal: toDateTimeLocalValue(event.startsAt),
      ticketPrice: event.ticketPrice,
    });
    setError(null);
    setFeedback(null);
  }

  async function handleSaveEdit(e: FormEvent) {
    e.preventDefault();
    if (!token || !editingId) return;
    setError(null);
    setFeedback(null);

    const parsedStart = new Date(editForm.startsAtLocal);
    if (Number.isNaN(parsedStart.getTime())) {
      setError('Please provide a valid start date and time.');
      return;
    }

    setSavingEdit(true);
    try {
      const res = await updateAdminEvent(token, editingId, {
        eventCode: editForm.eventCode.trim(),
        name: editForm.name.trim(),
        venue: editForm.venue.trim(),
        category: editForm.category.trim(),
        startsAt: parsedStart.toISOString(),
        ticketPrice: editForm.ticketPrice.trim(),
      });
      setFeedback(`Updated event ${res.event.eventCode}.`);
      setEditingId(null);
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update event');
    } finally {
      setSavingEdit(false);
    }
  }

  async function handleAddSeats(event: EventItem) {
    if (!token) return;
    setError(null);
    setFeedback(null);

    const raw = seatInputs[event.id] ?? '';
    const additionalSeats = Number.parseInt(raw, 10);
    if (!/^\d+$/.test(raw.trim()) || additionalSeats < 1) {
      setError('Additional seats must be a positive integer.');
      return;
    }

    setBusyEventId(event.id);
    try {
      const res = await addAdminEventSeats(token, event.id, additionalSeats);
      setFeedback(
        `Added ${additionalSeats} seats to ${res.event.eventCode} (${res.event.availableSeats} available).`,
      );
      setSeatInputs((prev) => ({ ...prev, [event.id]: '' }));
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add seats');
    } finally {
      setBusyEventId(null);
    }
  }

  async function handleDelete(event: EventItem) {
    if (!token) return;
    setError(null);
    setFeedback(null);
    setBusyEventId(event.id);
    try {
      await deleteAdminEvent(token, event.id);
      setFeedback(`Soft-deleted event ${event.eventCode}.`);
      if (editingId === event.id) {
        setEditingId(null);
      }
      await loadEvents();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete event');
    } finally {
      setBusyEventId(null);
    }
  }

  const totalSeatsAcrossEvents = events.reduce((sum, evt) => sum + evt.totalSeats, 0);
  const availableSeatsAcrossEvents = events.reduce((sum, evt) => sum + evt.availableSeats, 0);

  return (
    <div className="space-y-8">
      <div className="flex flex-col justify-between gap-4 border-b border-zinc-200 pb-4 sm:flex-row sm:items-end">
        <div>
          <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-400">
            BOX OFFICE CONSOLE
          </p>
          <h1 className="mt-1 text-3xl font-medium uppercase tracking-[0.03em] text-zinc-950">
            Admin Event Management
          </h1>
          <p className="mt-1 text-sm text-zinc-600">
            Create upcoming events, update event metadata, add seat inventory, or soft-delete
            events.
          </p>
        </div>

        {!loading && (
          <div className="flex flex-wrap gap-2 text-xs font-medium uppercase tracking-wider">
            <span className="rounded-full border border-zinc-300 bg-white px-3 py-1.5 text-zinc-800">
              {events.length} Active Events
            </span>
            <span className="rounded-full bg-zinc-950 px-3 py-1.5 text-white">
              {availableSeatsAcrossEvents} / {totalSeatsAcrossEvents} Seats Open
            </span>
          </div>
        )}
      </div>

      {error && (
        <div
          role="alert"
          className="border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"
        >
          {error}
        </div>
      )}

      {feedback && (
        <div
          role="status"
          className="border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          {feedback}
        </div>
      )}

      <section className="border border-zinc-200 bg-white p-6">
        <h2 className="text-base font-medium uppercase tracking-[0.06em] text-zinc-950">
          Create New Event
        </h2>
        <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <EventMetadataFields
            idPrefix="create"
            values={createForm}
            onChange={(field, value) => setCreateForm((p) => ({ ...p, [field]: value }))}
          />

          <div>
            <label htmlFor="create-seats" className="block text-xs font-medium text-zinc-700">
              Total Seats
            </label>
            <input
              id="create-seats"
              type="number"
              min={1}
              step={1}
              required
              value={createForm.totalSeats}
              onChange={(e) => setCreateForm((p) => ({ ...p, totalSeats: e.target.value }))}
              className="mt-1 w-full border border-zinc-200 bg-zinc-50/70 px-3 py-2 text-sm text-zinc-950 transition focus:border-zinc-950 focus:bg-white focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1.5 rounded-full border border-zinc-950 bg-zinc-950 px-5 py-2.5 text-xs font-medium uppercase tracking-[0.08em] text-white transition hover:bg-zinc-800 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{creating ? 'Creating...' : 'Create Event'}</span>
            </button>
          </div>
        </form>
      </section>

      {editingId && (
        <section className="border border-zinc-950 bg-zinc-50 p-6">
          <h2 className="text-base font-medium uppercase tracking-[0.06em] text-zinc-950">
            Edit Event Details
          </h2>
          <p className="mt-1 text-xs text-zinc-600">
            Seat totals are managed through the Add Seats action below.
          </p>
          <form onSubmit={handleSaveEdit} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <EventMetadataFields
              idPrefix="edit"
              values={editForm}
              onChange={(field, value) => setEditForm((p) => ({ ...p, [field]: value }))}
              inputClassName="mt-1 w-full border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-950 focus:border-zinc-950 focus:outline-none"
            />

            <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-full border border-zinc-950 bg-zinc-950 px-5 py-2 text-xs font-medium uppercase tracking-[0.08em] text-white transition hover:bg-zinc-800 disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="rounded-full border border-zinc-300 bg-white px-5 py-2 text-xs font-medium uppercase tracking-[0.08em] text-zinc-700 transition hover:border-zinc-950 hover:text-zinc-950"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-base font-medium uppercase tracking-[0.06em] text-zinc-950">
          Active Upcoming Events
        </h2>
        {loading ? (
          <div
            className="h-32 animate-pulse border border-zinc-200 bg-white p-5"
            aria-busy="true"
          />
        ) : events.length === 0 ? (
          <p className="border border-dashed border-zinc-300 bg-zinc-50/50 p-8 text-center text-sm text-zinc-600">
            No active upcoming events found.
          </p>
        ) : (
          <div className="space-y-3">
            {events.map((event) => {
              const theme = getCategoryTheme(event.category);
              return (
                <article
                  key={event.id}
                  className="flex flex-col justify-between gap-4 border border-zinc-200 bg-white p-5 transition hover:border-zinc-950 lg:flex-row lg:items-center"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-zinc-950">
                        {event.eventCode}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium uppercase tracking-wider ${theme.badge}`}
                      >
                        {event.category}
                      </span>
                    </div>
                    <h3 className="text-lg font-medium text-zinc-950">{event.name}</h3>
                    <p className="text-sm text-zinc-600">
                      {event.venue} • {formatDateTime(event.startsAt)} •{' '}
                      <span className="font-semibold text-zinc-950">
                        {formatCurrency(event.ticketPrice)}
                      </span>{' '}
                      • {event.availableSeats}/{event.totalSeats} seats available
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center gap-1.5">
                      <label htmlFor={`seats-${event.id}`} className="sr-only">
                        Add seats for {event.eventCode}
                      </label>
                      <input
                        id={`seats-${event.id}`}
                        type="number"
                        min={1}
                        step={1}
                        placeholder="+seats"
                        value={seatInputs[event.id] ?? ''}
                        onChange={(e) =>
                          setSeatInputs((p) => ({ ...p, [event.id]: e.target.value }))
                        }
                        className="w-24 border border-zinc-200 bg-zinc-50/70 px-2.5 py-1.5 text-sm focus:border-zinc-950 focus:bg-white focus:outline-none"
                      />
                      <button
                        type="button"
                        disabled={busyEventId === event.id}
                        onClick={() => void handleAddSeats(event)}
                        className="rounded-full border border-zinc-950 bg-zinc-950 px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.06em] text-white transition hover:bg-zinc-800 disabled:opacity-60"
                      >
                        Add Seats
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => startEdit(event)}
                      className="inline-flex items-center gap-1 rounded-full border border-zinc-300 bg-white px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.06em] text-zinc-800 transition hover:border-zinc-950 hover:text-zinc-950"
                    >
                      <Pencil className="h-3 w-3" aria-hidden="true" />
                      <span>Edit</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyEventId === event.id}
                      onClick={() => void handleDelete(event)}
                      className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-white px-3.5 py-1.5 text-xs font-medium uppercase tracking-[0.06em] text-rose-700 transition hover:bg-rose-50 disabled:opacity-60"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
