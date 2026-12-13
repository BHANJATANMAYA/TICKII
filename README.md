# Event Ticket Booking System

Full-stack TDD Event Ticket Booking System built as a TypeScript monorepo using npm workspaces (`apps/api` and `apps/web`).

> **Status:** Phase 2 (Authentication API) complete; Events, Bookings, and Frontend SPA pending subsequent phases.

## Planned Tech Stack

- **Backend (`apps/api`)**: Node.js (`v22.16.0`), TypeScript, Express, Prisma ORM, PostgreSQL
- **Frontend (`apps/web`)**: React, TypeScript, Vite, Tailwind CSS
- **Testing**: Vitest + Supertest (API/unit/integration), Playwright (E2E)
- **Database Infrastructure**: PostgreSQL (`docker-compose.yml`)

## Implemented Features

- **Authentication (`apps/api`)**:
  - `POST /api/auth/register` — validates `name`, `email`, and `password`, hashes passwords with `bcryptjs`, rejects duplicate emails (`409`), enforces `USER` role, and returns safe user fields + signed JWT (`201`).
  - `POST /api/auth/login` — verifies email/password credentials and returns safe user fields + signed JWT (`200`), or `401` for invalid credentials.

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
- [ ] Phase 3+: Events CRUD, Seat Management, Bookings & Cancellations (`apps/api`)
- [ ] React + Tailwind SPA (`apps/web`)
- [ ] Playwright E2E test suite
- [ ] Test report summary
- [ ] Application screenshots
- [ ] **My AI Usage** section documenting AI collaboration workflow, tools, and prompts
- [ ] Unedited prompt exports in `prompts/`
