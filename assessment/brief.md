# Assessment Brief: TDD Kata — Event Ticket Booking System

> Preserved faithfully from the assessment requirements received on 2026-12-13 (via Crosswalk handoff `#vsvpjt`).

## Core Assessment Requirements

- **Kata Topic**: Full-stack TDD Event Ticket Booking System
- **Authentication & Authorization**:
  - REST API with register/login JWT authentication
  - Admin-only event CRUD and add seats
- **Event & Booking Functionality**:
  - Upcoming event listing and search
  - User booking, viewing own bookings, and cancellation
  - Unique event codes
  - Positive integer ticket count validation
  - Reject bookings/operations for past events
  - Atomic seat decrement on booking and atomic seat increment on cancellation
  - Booking price snapshot, timestamp, and `confirmed`/`cancelled` status
- **Frontend**:
  - React SPA styled with Tailwind CSS
- **Persistence**:
  - Real persistent database (PostgreSQL; do not use an in-memory DB)
- **Engineering & Delivery Requirements**:
  - Meaningful TDD Red-Green-Refactor commit history
  - Fresh repository whose first commit is after assessment receipt
  - Public GitHub repository or bundle
  - Detailed `README.md` including:
    - `My AI Usage` section
    - Setup instructions
    - Screenshots
    - Test report
  - `prompts/` folder containing unedited exports / full histories
  - AI co-author trailer on AI-assisted commits

## Target Stack

- TypeScript, Node.js, Express, Prisma, PostgreSQL
- React, Vite, Tailwind CSS
- Vitest, Supertest, Playwright
