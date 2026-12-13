# Event Ticket Booking System

Full-stack TDD Event Ticket Booking System built as a TypeScript monorepo using npm workspaces (`apps/api` and `apps/web`).

> **Status:** Phase 5 (Booking Cancellation API) complete; Frontend SPA and Playwright E2E pending subsequent phases.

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
   npm run typecheck
   npm run build
   ```
6. **Run API dev server**:
   ```bash
   npm run dev:api
   ```

## Planned Deliverables (TODO)

- [x] Phase 1: Fresh TypeScript monorepo & PostgreSQL Docker setup
- [x] Phase 2: Authentication (`POST /api/auth/register`, `POST /api/auth/login`) via TDD
- [x] Phase 3: Events Admin CRUD, Add Seats, and Upcoming Discovery/Search (`apps/api`) via TDD
- [x] Phase 4: Bookings Creation & Own-Bookings Listing (`apps/api`) via TDD
- [x] Phase 5: Booking Cancellation & Atomic Seat Restoration (`apps/api`) via TDD
- [ ] Phase 6+: Frontend SPA (`apps/web`) & Playwright E2E Suite
- [ ] React + Tailwind SPA (`apps/web`)
- [ ] Playwright E2E test suite
- [ ] Test report summary
- [ ] Application screenshots
- [ ] **My AI Usage** section documenting AI collaboration workflow, tools, and prompts
- [ ] Unedited prompt exports in `prompts/`
