# TICKII — Event Ticket Booking System

Full-stack **Event Ticket Booking System** built with strict **Test-Driven Development (RED → GREEN → REFACTOR)** as a TypeScript monorepo (`apps/api` and `apps/web`) backed by PostgreSQL 16 and Prisma ORM.

## Architecture & Tech Stack

- **Monorepo**: npm workspaces (`apps/api`, `apps/web`), shared `tsconfig.base.json`, Node.js `v22.16.0`
- **Backend (`apps/api`)**: TypeScript, Express, Prisma ORM (`Prisma.Decimal` for money), PostgreSQL 16 (`docker-compose.yml`), Zod validation, `bcryptjs` password hashing, `jsonwebtoken` JWT auth
- **Frontend (`apps/web`)**: React 18, TypeScript, React Router v6, Vite, Tailwind CSS, Lucide Icons
- **Testing**:
  - **API Integration & Unit**: Vitest + Supertest against real PostgreSQL (`?schema=test`)
  - **Frontend Component/SPA**: Vitest + React Testing Library + `jsdom`
  - **End-to-End**: Playwright (Chromium) against live Express + Vite + PostgreSQL

## Repository Structure

```text
.
├── apps/
│   ├── api/                 # Express + Prisma + PostgreSQL REST API & integration tests
│   └── web/                 # React + Vite + Tailwind SPA, unit tests & Playwright E2E
├── assessment/              # Preserved assessment brief & source notes
├── docs/screenshots/        # Real desktop & mobile screenshots captured via Playwright
├── prompts/                 # Sanitized raw Antigravity transcript & Crosswalk bridge log
├── docker-compose.yml       # PostgreSQL 16 service definition
├── package.json             # npm workspaces root scripts
└── tsconfig.base.json       # Shared strict TypeScript compiler configuration
```

## Features

### Authentication & Authorization
- `POST /api/auth/register`: Validates `name`, `email`, and `password` (min 8 chars), normalizes emails, hashes passwords with `bcryptjs`, rejects duplicates (`409`), strictly assigns `USER` role (never accepts `role` from request), and returns safe user fields + signed JWT (`201`).
- `POST /api/auth/login`: Verifies credentials (`200` with safe user + JWT; `401` on invalid credentials).

### Events (Admin Management & Public Discovery)
- `GET /api/events`: Public listing of upcoming (`startsAt > now`), non-deleted events ordered deterministically (`startsAt ASC, id ASC`). Supports composable filters: `q`, `name`, `venue`, `category`, `date` (`YYYY-MM-DD`), `startDate`, `endDate`, `minPrice`, and `maxPrice`.
- `GET /api/events/:id`: Public active event detail lookup (`404` if missing or soft-deleted).
- `POST /api/events` *(JWT + `ADMIN`)*: Creates an event with unique `eventCode`, `Decimal(10, 2)` `ticketPrice`, positive integer `totalSeats`, and initializes `availableSeats = totalSeats` (`201`).
- `PATCH /api/events/:id` *(JWT + `ADMIN`)*: Updates mutable metadata (`eventCode`, `name`, `venue`, `category`, `startsAt`, `ticketPrice`); rejects direct `totalSeats`/`availableSeats` modifications (`400`).
- `POST /api/events/:id/seats` *(JWT + `ADMIN`)*: Atomically increments both `totalSeats` and `availableSeats` by a positive integer `additionalSeats` inside a Prisma transaction.
- `DELETE /api/events/:id` *(JWT + `ADMIN`)*: Soft-deletes an event (`deletedAt` timestamp) while preserving database rows for historical bookings.

### Bookings & Cancellations
- `POST /api/bookings` *(JWT)*: Validates positive integer `ticketCount`, rejects missing/soft-deleted (`404`) and past/started (`400`) events, prevents concurrent overselling via atomic conditional `UPDATE` inside a PostgreSQL transaction (`409` on insufficient seats), and saves `unitPrice` snapshot, Decimal `totalPrice`, `bookedAt` timestamp, and `CONFIRMED` status (`201`).
- `GET /api/bookings/me` *(JWT)*: Returns only the authenticated user's bookings ordered newest first (`bookedAt DESC, id DESC`) with event summary.
- `POST /api/bookings/:id/cancel` *(JWT, booking owner only)*: Uses an atomic compare-and-swap (`CONFIRMED → CANCELLED`) inside a PostgreSQL transaction to prevent double seat restoration, enforces owner-only access (`403`) and pre-event deadline (`400` if started, `409` if already cancelled), preserves price snapshots, sets `cancelledAt`, and restores exact `ticketCount` seats.

### Frontend SPA Routes (`apps/web`)
- `/`: Public upcoming event discovery with search (`q`), advanced filters, loading skeletons, empty state, and error retry.
- `/events/:id`: Event details, seat availability, integer-cent decimal-safe total preview, Sold Out / Started guards, and booking checkout.
- `/login` & `/register`: Member sign-in and `USER`-only registration (no role selector).
- `/bookings`: Authenticated user's booking history with pre-event cancellation and instant refresh.
- `/admin`: Admin-only console (`role === 'ADMIN'`) for creating, editing metadata, adding seats, and soft-deleting events.

## Prerequisites

- **Node.js**: `>= 22.16.0` (verified on `v22.16.0`) and **npm** (`>= 10.0.0`)
- **Docker Desktop / Docker Engine** (for PostgreSQL 16 via `docker-compose.yml`)

## Setup Instructions

1. **Install workspace dependencies**:
   ```bash
   npm install
   ```
2. **Configure environment files**:
   - Copy `.env.example` → `.env`
   - Copy `apps/api/.env.example` → `apps/api/.env` and set a strong `JWT_SECRET` (at least 32 characters)
   - Copy `apps/web/.env.example` → `apps/web/.env`
3. **Start PostgreSQL 16**:
   ```bash
   npm run db:up
   ```
4. **Apply Prisma migrations**:
   - Development (`schema=public`):
     ```bash
     npm run prisma:migrate
     ```
   - Isolated Test Schema (`schema=test`, used by Vitest API integration tests & Playwright E2E):
     - **PowerShell**:
       ```powershell
       $env:DATABASE_URL="postgresql://postgres:postgres@localhost:5432/event_booking?schema=test"; npx --workspace=@event-booking/api prisma migrate deploy
       ```
     - **Bash**:
       ```bash
       DATABASE_URL="postgresql://postgres:postgres@localhost:5432/event_booking?schema=test" npx --workspace=@event-booking/api prisma migrate deploy
       ```
5. **Seed local demo data (optional, for manual exploration)**:
   ```bash
   npm run db:seed
   ```
   Creates demo accounts (`demo@tickii.local` / `DemoUser123!` and `admin@tickii.local` / `DemoAdmin123!`) and 4 upcoming sample events.
6. **Start development servers** (API on `:4000`, Vite SPA on `:5173` with `/api` proxy):
   ```bash
   npm run dev:api
   npm run dev:web
   ```

## Security & Safe Admin Bootstrap

- **JWT Storage Tradeoff**: The SPA stores `{ token, user }` in `localStorage` (`tickii_auth_session`) for stateless `Authorization: Bearer` requests across page reloads, never logs tokens, and automatically logs out on `401` responses. For higher XSS resilience in production, tokens could be moved to `HttpOnly; Secure; SameSite=Lax` cookies.
- **Safe Local Admin Bootstrap**: Public registration (`POST /api/auth/register`) strictly enforces `USER` role. To promote an existing registered user to `ADMIN` locally:
  ```bash
  docker exec -it event-booking-postgres psql -U postgres -d event_booking -c "UPDATE users SET role = 'ADMIN' WHERE email = 'admin@example.com';"
  ```
  Sign out and sign back in so the issued JWT reflects `role: "ADMIN"`.

## Testing & Verification

### Commands
- `npm run test:api` — Vitest + Supertest integration & unit suite against PostgreSQL (`?schema=test`)
- `npm run test:web` — Vitest + React Testing Library SPA suite (`jsdom`)
- `npm run test:e2e` — Playwright Chromium E2E suite against live Express (`:4005`), Vite (`:5175`), and PostgreSQL (`?schema=test`)
- `npm run typecheck` — Strict TypeScript checks across both workspaces
- `npm run build` — Production `tsc` + `vite build`
- `npx --workspace=@event-booking/api prisma validate` — Prisma schema validation

### Test Report (Observed Results)

| Suite | Command | Scope | Result |
| --- | --- | --- | --- |
| API Integration & Unit | `npm run test:api` | Env config (3), Auth (8), Events CRUD/Search/Seats (11), Bookings + Concurrency (10), Cancellation + Concurrency (7) | **39 passed (5 files)** |
| Frontend SPA | `npm run test:web` | Decimal money math (2), Discovery/Filters, Auth, Booking, Cancel, 401 Logout, Sold-Out, Admin RBAC (8) | **10 passed (2 files)** |
| End-to-End (Playwright) | `npm run test:e2e` | Register, Browse/Filter/Empty, Sold-Out/Started guards, Book, Owner isolation (`403`), Cancel + Seat Restore, Admin CRUD/Add-Seats/Soft-Delete | **1 passed (Chromium)** |
| Typecheck & Build | `npm run typecheck && npm run build` | `@event-booking/api` + `@event-booking/web` | **Passed** |
| Prisma Schema | `npx --workspace=@event-booking/api prisma validate` | `apps/api/prisma/schema.prisma` | **Valid** |

## Screenshots

Captured from the live running Express + Vite + PostgreSQL 16 application using Playwright (`apps/web/scripts/capture-screenshots.mjs`):

### Desktop (`1280×800`)
- **Public Event Discovery & Filters** (`docs/screenshots/01-events-desktop.png`):
  ![Public Event Discovery Desktop](docs/screenshots/01-events-desktop.png)
- **Event Detail & Decimal Booking Flow** (`docs/screenshots/02-event-detail-booking-desktop.png`):
  ![Event Detail and Booking Desktop](docs/screenshots/02-event-detail-booking-desktop.png)
- **My Bookings & Pre-Event Cancellation** (`docs/screenshots/03-my-bookings-desktop.png`):
  ![My Bookings Desktop](docs/screenshots/03-my-bookings-desktop.png)
- **Admin Event Management Console** (`docs/screenshots/04-admin-console-desktop.png`):
  ![Admin Event Management Desktop](docs/screenshots/04-admin-console-desktop.png)

### Mobile (`390×844`)
- **Public Event Discovery (Mobile)** (`docs/screenshots/05-events-mobile.png`):
  ![Public Event Discovery Mobile](docs/screenshots/05-events-mobile.png)
- **My Bookings (Mobile)** (`docs/screenshots/06-my-bookings-mobile.png`):
  ![My Bookings Mobile](docs/screenshots/06-my-bookings-mobile.png)

## Known Limitations

- `GET /api/events` and `/admin` return active upcoming events (`startsAt > now`, `deletedAt: null`) without pagination; large catalogs would benefit from cursor/page parameters.
- JWT authentication is stateless (`localStorage`), so token revocation before expiry is not implemented.
- `prompts/` includes the complete sanitized Antigravity transcript and Crosswalk coordination log; the user's private ChatGPT web conversation export must be exported directly from ChatGPT by the user (see [prompts/README.md](prompts/README.md)).

## My AI Usage

### AI Tools & Workflow
- **ChatGPT** (architecture, phased TDD planning, code/QA review via Crosswalk bridge) and **Google Antigravity** (repository scaffolding, PostgreSQL/Prisma migrations, RED → GREEN → REFACTOR implementation, test execution, and Playwright verification).
- Development was split into 7 strict phases coordinated through Crosswalk (`to/chatgptantigravitytanmaybhanja1`), requiring clean preflight checks, genuine failing RED tests before production code, GREEN implementations, and REFACTOR commits at each stage.

### Human Review & Verification Responsibility
- All AI-generated code, database constraints, concurrency logic, and UI flows were reviewed against assessment requirements and verified against a real containerized PostgreSQL 16 database (`39` API integration/unit tests, `10` frontend component tests, and `1` full-stack Playwright E2E flow), plus visual inspection of all `6` captured screenshots.
- Local secrets, `.env` files, and credentials were excluded via `.gitignore` and redacted from `prompts/` exports.

### Commit Attribution Convention
- AI-assisted commits carry `Co-authored-by` trailers for the collaborating tools using non-GitHub-user noreply addresses:
  - `Co-authored-by: ChatGPT <chatgpt@noreply.openai.com>`
  - `Co-authored-by: Antigravity <antigravity@noreply.deepmind.google>`
