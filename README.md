# Event Ticket Booking System

Full-stack TDD Event Ticket Booking System built as a TypeScript monorepo using npm workspaces (`apps/api` and `apps/web`).

> **Status:** Phase 6 (React + Tailwind SPA) complete; Playwright E2E suite, screenshots, test report, and `My AI Usage` pending final polish phase.

## Planned Tech Stack

- **Backend (`apps/api`)**: Node.js (`v22.16.0`), TypeScript, Express, Prisma ORM, PostgreSQL
- **Frontend (`apps/web`)**: React, TypeScript, Vite, Tailwind CSS
- **Testing**: Vitest + Supertest (API/unit/integration), Playwright (E2E)
- **Database Infrastructure**: PostgreSQL (`docker-compose.yml`)

## Implemented Features

- **Authentication (`apps/api`)**:
  - `POST /api/auth/register` — validates `name`, `email`, and `password`, hashes passwords with `bcryptjs`, rejects duplicate emails (`409`), enforces `USER` role, and returns safe user fields + signed JWT (`201`).
  - `POST /api/auth/login` — verifies email/password credentials and returns safe user fields + signed JWT (`200`), or `401` for invalid credentials.
- **Events (`apps/api`)**:
  - `GET /api/events` — public listing of upcoming (`startsAt > now`), non-deleted events ordered deterministically (`startsAt ASC, id ASC`). Supports composable query params: `q`, `name`, `venue`, `category`, `date` (`YYYY-MM-DD`), `startDate`, `endDate`, `minPrice`, `maxPrice`. Returns `{ events: SerializedEvent[] }`.
  - `GET /api/events/:id` — public single active event lookup (`200` `{ event }`, `404` if missing or soft-deleted).
  - `POST /api/events` *(JWT + `ADMIN`)* — creates event with unique `eventCode`, PostgreSQL `Decimal(10, 2)` `ticketPrice` (serialized as 2-decimal string), and initializes `availableSeats = totalSeats` (`201` `{ event }`).
  - `PATCH /api/events/:id` *(JWT + `ADMIN`)* — updates mutable fields (`eventCode`, `name`, `venue`, `category`, `startsAt`, `ticketPrice`); rejects direct `totalSeats`/`availableSeats` modifications (`400`).
  - `POST /api/events/:id/seats` *(JWT + `ADMIN`)* — accepts `{ additionalSeats }` (positive integer) and atomically increments both `totalSeats` and `availableSeats` (`200` `{ event }`).
  - `DELETE /api/events/:id` *(JWT + `ADMIN`)* — soft-deletes event by setting `deletedAt` while keeping the database row (`200` `{ event }`).
- **Bookings (`apps/api`)**:
  - `POST /api/bookings` *(JWT)* — accepts `{ eventId, ticketCount }` (positive integer), rejects past/started (`400`) or missing/soft-deleted (`404`) events, atomically decrements `availableSeats` inside a PostgreSQL transaction (returning `409` on insufficient seats), and stores a `CONFIRMED` booking with `unitPrice` snapshot, Decimal `totalPrice`, and `bookedAt` timestamp (`201` `{ booking }`).
  - `GET /api/bookings/me` *(JWT)* — returns the authenticated user's own bookings ordered newest first (`bookedAt DESC, id DESC`) with event summary (`200` `{ bookings }`).
  - `POST /api/bookings/:id/cancel` *(JWT, booking owner only)* — atomically transitions `CONFIRMED` → `CANCELLED` before `startsAt`, sets `cancelledAt`, preserves price snapshots, and restores exact `ticketCount` seats (`200` `{ booking }`, `403` for non-owners, `404` if missing, `400` if event started, `409` if already cancelled).
- **Frontend SPA (`apps/web`)**:
  - `/` — Public upcoming event discovery with search (`q`) and composable filters (`name`, `venue`, `category`, `date`, `startDate`, `endDate`, `minPrice`, `maxPrice`).
  - `/events/:id` — Event details, seat availability, Decimal-safe total calculation, and booking reservation flow.
  - `/login` & `/register` — Member authentication (registration strictly creates `USER` accounts; never exposes `ADMIN` role selection).
  - `/bookings` — Authenticated user's booking history with pre-event cancellation.
  - `/admin` — Admin-only console (`role === 'ADMIN'`) for creating, editing metadata, adding seats, and soft-deleting events.

## Repository Structure

```text
.
├── apps/
│   ├── api/            # Express + TypeScript + Prisma backend
│   └── web/            # React + TypeScript + Vite + Tailwind SPA
├── assessment/         # Preserved assessment brief & requirements
├── prompts/            # Unedited AI prompt exports & session histories
├── docker-compose.yml  # PostgreSQL 16 service definition
├── package.json        # npm workspaces root configuration
└── tsconfig.base.json  # Shared strict TypeScript config
```

## Setup & Test Instructions

1. **Install dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   - Copy `.env.example` to `.env`
   - Copy `apps/api/.env.example` to `apps/api/.env` (and set a strong `JWT_SECRET` of at least 32 characters)
   - Copy `apps/web/.env.example` to `apps/web/.env`
3. **Start PostgreSQL 16**:
   - Ensure Docker Desktop / Docker Engine is running, then run:
     ```bash
     npm run db:up
     ```
4. **Apply Prisma migrations**:
   ```bash
   npm run prisma:migrate
   ```
   To initialize the isolated `?schema=test` PostgreSQL schema used by API integration tests:
   - PowerShell:
     ```powershell
     $env:DATABASE_URL="postgresql://postgres:postgres@localhost:5432/event_booking?schema=test"; npx --workspace=@event-booking/api prisma migrate deploy
     ```
   - Bash:
     ```bash
     DATABASE_URL="postgresql://postgres:postgres@localhost:5432/event_booking?schema=test" npx --workspace=@event-booking/api prisma migrate deploy
     ```
5. **Run verification checks**:
   ```bash
   npm run test:api
   npm run test:web
   npm run typecheck
   npm run build
   ```
6. **Run dev servers** (API on `:4000`, Vite SPA on `:5173` with `/api` proxy):
   ```bash
   npm run dev:api
   npm run dev:web
   ```

## Security & Admin Setup Notes

- **JWT Storage Tradeoff**: The SPA stores the signed JWT and safe user profile in `localStorage` (`tickii_auth_session`) for straightforward stateless `Authorization: Bearer` API calls across page reloads, and automatically clears the session on `401` responses. A production hardening upgrade would move the JWT into an `HttpOnly; Secure; SameSite=Lax` cookie to mitigate XSS token theft.
- **Local Admin Bootstrap**: Public `POST /api/auth/register` always creates a `USER` account and ignores/disallows self-promotion. To grant `ADMIN` access locally after registering a user, update the row directly in PostgreSQL:
  ```bash
  docker exec -it event-booking-postgres psql -U postgres -d event_booking -c "UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com';"
  ```

## Planned Deliverables (TODO)

- [x] Phase 1: Fresh TypeScript monorepo & PostgreSQL Docker setup
- [x] Phase 2: Authentication (`POST /api/auth/register`, `POST /api/auth/login`) via TDD
- [x] Phase 3: Events Admin CRUD, Add Seats, and Upcoming Discovery/Search (`apps/api`) via TDD
- [x] Phase 4: Bookings Creation & Own-Bookings Listing (`apps/api`) via TDD
- [x] Phase 5: Booking Cancellation & Atomic Seat Restoration (`apps/api`) via TDD
- [x] Phase 6: React + Tailwind SPA (`apps/web`)
- [ ] Phase 7: Playwright E2E test suite
- [ ] Test report summary
- [ ] Application screenshots
- [ ] **My AI Usage** section documenting AI collaboration workflow, tools, and prompts
- [ ] Unedited prompt exports in `prompts/`
