export type Role = 'USER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  createdAt: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}

export interface EventItem {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  ticketPrice: string;
  totalSeats: number;
  availableSeats: number;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EventSearchFilters {
  q?: string;
  name?: string;
  venue?: string;
  category?: string;
  date?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: string;
  maxPrice?: string;
}

export type BookingStatus = 'CONFIRMED' | 'CANCELLED';

export interface BookingEventSummary {
  id: string;
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  startsAt: string;
  deletedAt: string | null;
}

export interface BookingItem {
  id: string;
  userId: string;
  eventId: string;
  ticketCount: number;
  unitPrice: string;
  totalPrice: string;
  status: BookingStatus;
  bookedAt: string;
  cancelledAt: string | null;
  event: BookingEventSummary;
}
