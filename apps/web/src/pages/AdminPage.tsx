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
import { useAuth } from '../context/AuthContext';
import type { EventItem } from '../types/api';
import { formatDateTime, toDateTimeLocalValue } from '../utils/dates';
import { formatCurrency } from '../utils/money';

interface EventFormState {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAtLocal: string;
  ticketPrice: string;
  totalSeats: string;
}

const INITIAL_CREATE_STATE: EventFormState = {
  eventCode: '',
  name: '',
  venue: '',
  category: '',
  startsAtLocal: '',
  ticketPrice: '',
  totalSeats: '100',
};

export function AdminPage() {
  const { token, isAuthenticated, isAdmin } = useAuth();

  const [events, setEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const [createForm, setCreateForm] = useState<EventFormState>(INITIAL_CREATE_STATE);
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<Omit<EventFormState, 'totalSeats'>>({
    eventCode: '',
    name: '',
    venue: '',
    category: '',
    startsAtLocal: '',
    ticketPrice: '',
  });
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
        className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-rose-50 p-6 text-rose-900"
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

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Admin Event Management</h1>
        <p className="mt-1 text-sm text-slate-600">
          Create upcoming events, update event metadata, add seat inventory, or soft-delete events.
        </p>
      </div>

      {error && (
        <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          {error}
        </div>
      )}

      {feedback && (
        <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          {feedback}
        </div>
      )}

      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Create New Event</h2>
        <form onSubmit={handleCreate} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div>
            <label htmlFor="create-code" className="block text-xs font-medium text-slate-700">
              Event Code
            </label>
            <input
              id="create-code"
              type="text"
              required
              placeholder="CONF-2027"
              value={createForm.eventCode}
              onChange={(e) => setCreateForm((p) => ({ ...p, eventCode: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="create-name" className="block text-xs font-medium text-slate-700">
              Name
            </label>
            <input
              id="create-name"
              type="text"
              required
              value={createForm.name}
              onChange={(e) => setCreateForm((p) => ({ ...p, name: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="create-venue" className="block text-xs font-medium text-slate-700">
              Venue
            </label>
            <input
              id="create-venue"
              type="text"
              required
              value={createForm.venue}
              onChange={(e) => setCreateForm((p) => ({ ...p, venue: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="create-category" className="block text-xs font-medium text-slate-700">
              Category
            </label>
            <input
              id="create-category"
              type="text"
              required
              value={createForm.category}
              onChange={(e) => setCreateForm((p) => ({ ...p, category: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label htmlFor="create-starts" className="block text-xs font-medium text-slate-700">
              Starts At
            </label>
            <input
              id="create-starts"
              type="datetime-local"
              required
              value={createForm.startsAtLocal}
              onChange={(e) => setCreateForm((p) => ({ ...p, startsAtLocal: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="create-price" className="block text-xs font-medium text-slate-700">
                Price ($)
              </label>
              <input
                id="create-price"
                type="text"
                required
                placeholder="49.99"
                value={createForm.ticketPrice}
                onChange={(e) => setCreateForm((p) => ({ ...p, ticketPrice: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label htmlFor="create-seats" className="block text-xs font-medium text-slate-700">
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
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <button
              type="submit"
              disabled={creating}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>{creating ? 'Creating...' : 'Create Event'}</span>
            </button>
          </div>
        </form>
      </section>

      {editingId && (
        <section className="rounded-2xl border border-indigo-200 bg-indigo-50/40 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-slate-900">Edit Event Details</h2>
          <p className="mt-1 text-xs text-slate-600">
            Seat totals are managed through the Add Seats action below.
          </p>
          <form onSubmit={handleSaveEdit} className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <div>
              <label htmlFor="edit-code" className="block text-xs font-medium text-slate-700">
                Event Code
              </label>
              <input
                id="edit-code"
                type="text"
                required
                value={editForm.eventCode}
                onChange={(e) => setEditForm((p) => ({ ...p, eventCode: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-name" className="block text-xs font-medium text-slate-700">
                Name
              </label>
              <input
                id="edit-name"
                type="text"
                required
                value={editForm.name}
                onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-venue" className="block text-xs font-medium text-slate-700">
                Venue
              </label>
              <input
                id="edit-venue"
                type="text"
                required
                value={editForm.venue}
                onChange={(e) => setEditForm((p) => ({ ...p, venue: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-category" className="block text-xs font-medium text-slate-700">
                Category
              </label>
              <input
                id="edit-category"
                type="text"
                required
                value={editForm.category}
                onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-starts" className="block text-xs font-medium text-slate-700">
                Starts At
              </label>
              <input
                id="edit-starts"
                type="datetime-local"
                required
                value={editForm.startsAtLocal}
                onChange={(e) => setEditForm((p) => ({ ...p, startsAtLocal: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label htmlFor="edit-price" className="block text-xs font-medium text-slate-700">
                Price ($)
              </label>
              <input
                id="edit-price"
                type="text"
                required
                value={editForm.ticketPrice}
                onChange={(e) => setEditForm((p) => ({ ...p, ticketPrice: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm"
              />
            </div>

            <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
              <button
                type="submit"
                disabled={savingEdit}
                className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700 disabled:opacity-60"
              >
                {savingEdit ? 'Saving...' : 'Save Changes'}
              </button>
              <button
                type="button"
                onClick={() => setEditingId(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900">Active Upcoming Events</h2>
        {loading ? (
          <div className="h-32 animate-pulse rounded-2xl bg-white p-5" aria-busy="true" />
        ) : events.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-600">
            No active upcoming events found.
          </p>
        ) : (
          <div className="space-y-3">
            {events.map((event) => (
              <article
                key={event.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-semibold text-indigo-700">
                      {event.eventCode}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">
                      {event.category}
                    </span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{event.name}</h3>
                  <p className="text-sm text-slate-600">
                    {event.venue} • {formatDateTime(event.startsAt)} •{' '}
                    <span className="font-semibold text-slate-900">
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
                      className="w-24 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
                    />
                    <button
                      type="button"
                      disabled={busyEventId === event.id}
                      onClick={() => void handleAddSeats(event)}
                      className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:opacity-60"
                    >
                      Add Seats
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => startEdit(event)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Edit</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyEventId === event.id}
                    onClick={() => void handleDelete(event)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-200 px-3 py-1.5 text-sm font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-60"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
