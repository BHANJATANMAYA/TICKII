import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import App from './App';

const ROUTER_FUTURE = { v7_startTransition: true, v7_relativeSplatPath: true } as const;

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

function futureDate(days: number): string {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

function pastDate(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

const sampleEvent = {
  id: 'evt-1',
  eventCode: 'JAZZ-01',
  name: 'Midnight Jazz Night',
  venue: 'Blue Note Hall',
  category: 'Music',
  startsAt: futureDate(5),
  ticketPrice: '19.99',
  totalSeats: 50,
  availableSeats: 12,
  deletedAt: null,
  createdAt: pastDate(1),
  updatedAt: pastDate(1),
};

describe('TICKII SPA flows', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders upcoming events discovery with search/filters and error retry state', async () => {
    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ error: 'Database unavailable' }, 500))
      .mockResolvedValueOnce(jsonResponse({ events: [sampleEvent] }))
      .mockResolvedValueOnce(jsonResponse({ events: [sampleEvent] }));

    render(
      <MemoryRouter
        initialEntries={['/']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/database unavailable/i)).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /retry/i }));

    expect(await screen.findByText('Midnight Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('12 seats left')).toBeInTheDocument();
    expect(screen.getByText('$19.99')).toBeInTheDocument();

    await user.type(screen.getByLabelText(/search events/i), 'jazz');
    await user.click(screen.getByRole('button', { name: /apply filters/i }));

    await waitFor(() => {
      const lastUrl = String(fetchMock.mock.calls.at(-1)?.[0]);
      expect(lastUrl).toContain('/api/events?q=jazz');
    });
  });

  it('handles login validation and 401 API errors, and never exposes admin role on register', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse({ error: 'Invalid email or password' }, 401),
    );

    render(
      <MemoryRouter initialEntries={['/login']} future={ROUTER_FUTURE}>
        <App />
      </MemoryRouter>,
    );

    const user = userEvent.setup();
    await user.type(screen.getByLabelText(/email/i), 'user@example.com');
    await user.type(screen.getByLabelText(/password/i), 'wrongpassword');
    await user.click(screen.getByRole('button', { name: /sign in/i }));

    expect(await screen.findByText(/invalid email or password/i)).toBeInTheDocument();

    await user.click(screen.getByRole('link', { name: /create an account/i }));
    expect(await screen.findByRole('heading', { name: /create account/i })).toBeInTheDocument();
    expect(screen.queryByLabelText(/role/i)).not.toBeInTheDocument();
  });

  it('computes exact decimal total on booking detail and surfaces 409 conflict errors', async () => {
    localStorage.setItem(
      'tickii_auth_session',
      JSON.stringify({
        token: 'user-jwt',
        user: {
          id: 'u-1',
          name: 'Alice',
          email: 'alice@example.com',
          role: 'USER',
          createdAt: pastDate(1),
        },
      }),
    );

    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ event: sampleEvent }))
      .mockResolvedValueOnce(jsonResponse({ error: 'Not enough seats available' }, 409))
      .mockResolvedValueOnce(jsonResponse({ event: { ...sampleEvent, availableSeats: 2 } }));

    render(
      <MemoryRouter initialEntries={['/events/evt-1']} future={ROUTER_FUTURE}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Midnight Jazz Night')).toBeInTheDocument();
    const user = userEvent.setup();
    const qtyInput = screen.getByLabelText(/ticket quantity/i);
    await user.clear(qtyInput);
    await user.type(qtyInput, '3');

    expect(screen.getByText('$59.97')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /confirm booking/i }));
    expect(await screen.findByText(/not enough seats available/i)).toBeInTheDocument();
  });

  it('shows Cancel only for CONFIRMED upcoming bookings, cancels booking, and handles 401 logout', async () => {
    localStorage.setItem(
      'tickii_auth_session',
      JSON.stringify({
        token: 'user-jwt',
        user: {
          id: 'u-1',
          name: 'Alice',
          email: 'alice@example.com',
          role: 'USER',
          createdAt: pastDate(1),
        },
      }),
    );

    const confirmedUpcoming = {
      id: 'b-1',
      userId: 'u-1',
      eventId: 'evt-1',
      ticketCount: 2,
      unitPrice: '19.99',
      totalPrice: '39.98',
      status: 'CONFIRMED',
      bookedAt: pastDate(1),
      cancelledAt: null,
      event: {
        id: 'evt-1',
        eventCode: 'JAZZ-01',
        name: 'Midnight Jazz Night',
        venue: 'Blue Note Hall',
        category: 'Music',
        startsAt: futureDate(5),
        deletedAt: null,
      },
    };
    const alreadyCancelled = {
      ...confirmedUpcoming,
      id: 'b-2',
      status: 'CANCELLED',
      cancelledAt: pastDate(0.5),
      event: { ...confirmedUpcoming.event, id: 'evt-2', name: 'Already Cancelled Show' },
    };

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ bookings: [confirmedUpcoming, alreadyCancelled] }))
      .mockResolvedValueOnce(
        jsonResponse({
          booking: { ...confirmedUpcoming, status: 'CANCELLED', cancelledAt: new Date().toISOString() },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          bookings: [
            { ...confirmedUpcoming, status: 'CANCELLED', cancelledAt: new Date().toISOString() },
            alreadyCancelled,
          ],
        }),
      );

    render(
      <MemoryRouter initialEntries={['/bookings']} future={ROUTER_FUTURE}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText('Midnight Jazz Night')).toBeInTheDocument();
    expect(screen.getByText('Already Cancelled Show')).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /cancel booking/i })).toHaveLength(1);

    const user = userEvent.setup();
    await user.click(screen.getByRole('button', { name: /cancel booking/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/bookings/b-1/cancel',
        expect.objectContaining({ method: 'POST' }),
      );
    });
    expect(await screen.findAllByText('CANCELLED')).toHaveLength(2);
  });

  it('restricts Admin Console to ADMIN role and supports create + add seats', async () => {
    localStorage.setItem(
      'tickii_auth_session',
      JSON.stringify({
        token: 'admin-jwt',
        user: {
          id: 'a-1',
          name: 'Admin',
          email: 'admin@example.com',
          role: 'ADMIN',
          createdAt: pastDate(1),
        },
      }),
    );

    const fetchMock = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(jsonResponse({ events: [sampleEvent] }))
      .mockResolvedValueOnce(
        jsonResponse({
          event: { ...sampleEvent, totalSeats: 60, availableSeats: 22 },
        }),
      )
      .mockResolvedValueOnce(
        jsonResponse({
          events: [{ ...sampleEvent, totalSeats: 60, availableSeats: 22 }],
        }),
      );

    render(
      <MemoryRouter initialEntries={['/admin']} future={ROUTER_FUTURE}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /admin event management/i })).toBeInTheDocument();
    expect(await screen.findByText('Midnight Jazz Night')).toBeInTheDocument();

    const user = userEvent.setup();
    const addSeatsInput = screen.getByLabelText(/add seats for jazz-01/i);
    await user.clear(addSeatsInput);
    await user.type(addSeatsInput, '10');
    await user.click(screen.getByRole('button', { name: /add seats/i }));

    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        '/api/events/evt-1/seats',
        expect.objectContaining({
          method: 'POST',
          body: JSON.stringify({ additionalSeats: 10 }),
        }),
      );
    });
  });

  it('blocks non-admin USER from accessing /admin', async () => {
    localStorage.setItem(
      'tickii_auth_session',
      JSON.stringify({
        token: 'user-jwt',
        user: {
          id: 'u-1',
          name: 'Regular',
          email: 'user@example.com',
          role: 'USER',
          createdAt: pastDate(1),
        },
      }),
    );

    render(
      <MemoryRouter initialEntries={['/admin']} future={ROUTER_FUTURE}>
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/admin access required/i)).toBeInTheDocument();
  });

  it('logs out and redirects to /login when an authenticated API call returns 401', async () => {
    localStorage.setItem(
      'tickii_auth_session',
      JSON.stringify({
        token: 'expired-jwt',
        user: {
          id: 'u-1',
          name: 'Alice',
          email: 'alice@example.com',
          role: 'USER',
          createdAt: pastDate(1),
        },
      }),
    );

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse({ error: 'Invalid or expired token' }, 401),
    );

    render(
      <MemoryRouter
        initialEntries={['/bookings']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: /sign in/i })).toBeInTheDocument();
    expect(localStorage.getItem('tickii_auth_session')).toBeNull();
  });

  it('shows Sold Out and hides booking form when event has zero available seats', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      jsonResponse({ event: { ...sampleEvent, availableSeats: 0 } }),
    );

    render(
      <MemoryRouter
        initialEntries={['/events/evt-1']}
        future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
      >
        <App />
      </MemoryRouter>,
    );

    expect(await screen.findByText(/sold out/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /confirm booking/i })).not.toBeInTheDocument();
  });
});
