# Event Ticket Booking System

Full-stack TDD Event Ticket Booking System built as a TypeScript monorepo using npm workspaces (`apps/api` and `apps/web`).

> **Status:** Phase 1 repository bootstrap complete (no business features implemented yet).

## Planned Tech Stack

- **Backend (`apps/api`)**: Node.js (`v22.16.0`), TypeScript, Express, Prisma ORM, PostgreSQL
- **Frontend (`apps/web`)**: React, TypeScript, Vite, Tailwind CSS
- **Testing**: Vitest + Supertest (API/unit/integration), Playwright (E2E)
- **Database Infrastructure**: PostgreSQL (`docker-compose.yml`)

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

## Planned Setup Instructions (TODO)

1. **Install dependencies** (once npm network access is approved/available):
   ```bash
   npm install
   ```
2. **Configure environment variables**:
   - Copy `.env.example` to `.env`
   - Copy `apps/api/.env.example` to `apps/api/.env`
   - Copy `apps/web/.env.example` to `apps/web/.env`
3. **Start PostgreSQL**:
   - Ensure Docker Desktop / Docker Engine is running, then run:
     ```bash
     npm run db:up
     ```
4. **Database migrations & dev servers** *(TODO in Phase 2+)*:
   - `npm run prisma:generate`
   - `npm run prisma:migrate`
   - `npm run dev:api` / `npm run dev:web`

## Planned Deliverables (TODO)

- [ ] TDD Red-Green-Refactor implementation of domain & REST API (`apps/api`)
- [ ] React + Tailwind SPA (`apps/web`)
- [ ] Playwright E2E test suite
- [ ] Test report summary
- [ ] Application screenshots
- [ ] **My AI Usage** section documenting AI collaboration workflow, tools, and prompts
- [ ] Unedited prompt exports in `prompts/`
