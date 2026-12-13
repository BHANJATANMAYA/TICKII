import type {
  AuthResponse,
  BookingItem,
  EventItem,
  EventSearchFilters,
} from '../types/api';

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/api';

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

type UnauthorizedHandler = () => void;
let onUnauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorizedHandler = handler;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
  body?: unknown;
  token?: string | null;
  triggerAuthLogoutOn401?: boolean;
}

async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (options.token) {
    headers.Authorization = `Bearer ${options.token}`;
  }

  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: options.method ?? 'GET',
    headers,
    body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
  });

  const text = await response.text();
  let data: Record<string, unknown> | null = null;
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && options.triggerAuthLogoutOn401) {
      onUnauthorizedHandler?.();
    }
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(response.status, message);
  }

  return (data ?? {}) as T;
}

export function registerAccount(input: {
  name: string;
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/register', {
    method: 'POST',
    body: input,
  });
}

export function loginAccount(input: {
  email: string;
  password: string;
}): Promise<AuthResponse> {
  return apiRequest<AuthResponse>('/auth/login', {
    method: 'POST',
    body: input,
  });
}

export function fetchUpcomingEvents(
  filters: EventSearchFilters = {},
): Promise<{ events: EventItem[] }> {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (typeof value === 'string' && value.trim().length > 0) {
      params.set(key, value.trim());
    }
  }
  const qs = params.toString();
  return apiRequest<{ events: EventItem[] }>(`/events${qs ? `?${qs}` : ''}`);
}

export function fetchEventById(id: string): Promise<{ event: EventItem }> {
  return apiRequest<{ event: EventItem }>(`/events/${encodeURIComponent(id)}`);
}

export function createBookingRequest(
  token: string,
  input: { eventId: string; ticketCount: number },
): Promise<{ booking: BookingItem }> {
  return apiRequest<{ booking: BookingItem }>('/bookings', {
    method: 'POST',
    token,
    body: input,
    triggerAuthLogoutOn401: true,
  });
}

export function fetchMyBookings(token: string): Promise<{ bookings: BookingItem[] }> {
  return apiRequest<{ bookings: BookingItem[] }>('/bookings/me', {
    token,
    triggerAuthLogoutOn401: true,
  });
}

export function cancelBookingRequest(
  token: string,
  bookingId: string,
): Promise<{ booking: BookingItem }> {
  return apiRequest<{ booking: BookingItem }>(
    `/bookings/${encodeURIComponent(bookingId)}/cancel`,
    {
      method: 'POST',
      token,
      triggerAuthLogoutOn401: true,
    },
  );
}

export function createAdminEvent(
  token: string,
  input: {
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    startsAt: string;
    ticketPrice: string;
    totalSeats: number;
  },
): Promise<{ event: EventItem }> {
  return apiRequest<{ event: EventItem }>('/events', {
    method: 'POST',
    token,
    body: input,
    triggerAuthLogoutOn401: true,
  });
}

export function updateAdminEvent(
  token: string,
  eventId: string,
  input: {
    eventCode?: string;
    name?: string;
    venue?: string;
    category?: string;
    startsAt?: string;
    ticketPrice?: string;
  },
): Promise<{ event: EventItem }> {
  return apiRequest<{ event: EventItem }>(`/events/${encodeURIComponent(eventId)}`, {
    method: 'PATCH',
    token,
    body: input,
    triggerAuthLogoutOn401: true,
  });
}

export function addAdminEventSeats(
  token: string,
  eventId: string,
  additionalSeats: number,
): Promise<{ event: EventItem }> {
  return apiRequest<{ event: EventItem }>(`/events/${encodeURIComponent(eventId)}/seats`, {
    method: 'POST',
    token,
    body: { additionalSeats },
    triggerAuthLogoutOn401: true,
  });
}

export function deleteAdminEvent(
  token: string,
  eventId: string,
): Promise<{ event: EventItem }> {
  return apiRequest<{ event: EventItem }>(`/events/${encodeURIComponent(eventId)}`, {
    method: 'DELETE',
    token,
    triggerAuthLogoutOn401: true,
  });
}
