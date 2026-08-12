# Richpanel — Resolution Time Reporting

A full-stack application that calculates how many **business hours** an agent actually
spent on a support ticket, based on their working schedule — not the raw wall-clock
duration between when the ticket was opened and closed.

For example, a ticket opened Friday at 5 PM and closed Monday at 10 AM took ~65 wall-clock
hours, but if the assigned agent only works 9 AM–6 PM on weekdays, the *business* time is
just 1 hour (Friday 5–6 PM) + 1 hour (Monday 9–10 AM) = **2 hours**. Agent schedules can be
overnight (e.g. 22:00–06:00), can live in any IANA timezone, and the calculation is fully
DST-aware.

> An `AI_TRANSCRIPT.md` file in the repo root contains the full development log — every
> prompt and a summary of every response — for this AI-assisted implementation.

## Table of Contents

- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
  - [Option A — Docker Compose (recommended)](#option-a--docker-compose-recommended)
  - [Option B — Running natively](#option-b--running-natively)
- [Seeded Demo Data](#seeded-demo-data)
- [Database Schema](#database-schema)
- [Business-Hours Calculation](#business-hours-calculation)
- [API Reference](#api-reference)
- [Frontend Screens](#frontend-screens)
- [Testing](#testing)
- [Design Decisions & Trade-offs](#design-decisions--trade-offs)

## Architecture

A **modular monolith** — a single deployable backend with clearly separated internal
layers, backed by a single React SPA. No microservices, message queues, or container
orchestration; the scope doesn't warrant that complexity, and a monolith is easier to
run, test, and reason about for this problem size.

```
Browser (React SPA)
      │  HTTPS / JSON (Axios)
      ▼
Express API  ── routes → controllers → services → repositories ──▶ TypeORM ──▶ MySQL
                                            │
                                            └──▶ business-hours domain engine
                                                 (pure functions, zero framework
                                                  or DB dependencies, Luxon only)
```

The **business-hours engine** (`backend/src/domain/business-hours/`) is the most
important piece of this codebase. It is intentionally isolated from Express and the ORM —
it only knows about plain TypeScript types and Luxon — so it can be unit tested in
complete isolation and is trivially reusable if the transport or persistence layer ever
changes.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, React Router, TanStack React Query, Tailwind CSS |
| Backend | Node.js, Express, TypeScript |
| Database | MySQL 8, TypeORM |
| Date/Time | Luxon (all timezone/DST handling — no manual UTC-offset math anywhere) |
| Testing | Jest + Supertest (backend), Vitest + React Testing Library (frontend) |
| Local dev | Docker, Docker Compose |

## Project Structure

```
backend/
  src/
    entities/             TypeORM entities (Agent, Schedule, ScheduleDay, AgentSchedule)
    migrations/           Version-controlled schema migrations
    scripts/               Seed script (tsx-runnable)
    domain/business-hours/  Pure business-hours calculation engine (framework-free)
    routes/ · controllers/ · services/ · repositories/   Layered request pipeline
    validation/          Request body validation for every endpoint
    middleware/          Centralized error handling + request logging
    types/               API response DTOs
    config/              Env var loading, TypeORM DataSource singleton
  tests/
    domain/              Unit tests for the business-hours engine
    integration/         Supertest end-to-end API tests

frontend/
  src/
    pages/               ScheduleConfigurationPage, ResolutionTimeReportPage
    components/schedule/ · components/report/ · components/common/
    hooks/                React Query hooks (queries + mutations)
    services/            Axios API clients
    types/                Types mirroring the backend DTOs
    utils/                Formatting/validation helpers (no business-hours math here)

docker-compose.yml       mysql + backend + frontend, wired together
AI_TRANSCRIPT.md         Full development conversation log
```

## Getting Started

### Option A — Docker Compose (recommended)

This runs MySQL, the backend, and the frontend together, with migrations and seed data
applied automatically on startup.

```bash
docker-compose up --build
```

- Frontend: [http://localhost:5173](http://localhost:5173)
- Backend API: [http://localhost:3000/api](http://localhost:3000/api)
- MySQL: `localhost:3306` (user `root`, password `password`, database `richpanel`)

Run in the background with `docker-compose up -d --build`, tail logs with
`docker-compose logs -f backend`, and tear everything down with `docker-compose down`
(add `-v` to also drop the MySQL volume and start from a clean database next time).

> **Note:** if you already have a MySQL server running natively on your machine on port
> `3306`, the `mysql` service's port mapping will conflict. Either stop your local MySQL
> first, or change the `mysql` service's port mapping in `docker-compose.yml` (e.g.
> `'3307:3306'`) — the backend talks to MySQL over the internal Docker network via the
> `mysql` hostname regardless of the host-side port mapping.

### Option B — Running natively

Requires Node.js 20+ and a local MySQL 8 server.

```bash
# 1. Create the database
mysql -u root -p -e "CREATE DATABASE richpanel;"

# 2. Backend
cd backend
cp .env.example .env        # defaults to localhost:3306 — edit if your MySQL differs
npm install
npm run migration:run          # applies the schema (fresh/empty database only)
npm run seed                   # loads demo agents/schedules
npm run dev                     # starts on http://localhost:3000

# 3. Frontend (in a second terminal)
cd frontend
cp .env.example .env
npm install
npm run dev                     # starts on http://localhost:5173
```

## Seeded Demo Data

The seed script (`backend/src/scripts/seed.ts`) is idempotent — safe to re-run — and creates:

| Schedule | Timezone | Working Hours | Agents |
|---|---|---|---|
| India Support | `Asia/Kolkata` | Mon–Fri, 09:00–18:00 | Alice, Bob |
| US Support | `America/New_York` | Mon–Fri, 09:00–17:00 | David |
| Night Support | `Asia/Kolkata` | Mon–Fri, 18:00–02:00 (overnight) | Charlie |

Weekends are off on every schedule. This gives you a same-timezone pair (Alice/Bob), a
different-timezone/DST-observing schedule (David), and an overnight shift (Charlie) to
try the Resolution Time Report against out of the box.

## Database Schema

```
Agent ──(1:1 via AgentSchedule)── Schedule ──(1:many)── ScheduleDay
```

- **`Agent`** — id, name, email (unique).
- **`Schedule`** — id, name, IANA `timezone` string.
- **`ScheduleDay`** — one row per day of week (`0`=Sunday..`6`=Saturday, matching
  JavaScript's `Date#getDay()`), with `startTime`/`endTime` stored as `"HH:mm"` strings
  (they represent a *recurring* wall-clock time in the schedule's timezone, not a fixed
  instant) and an `isWorkingDay` flag. Unique on `(scheduleId, dayOfWeek)`.
- **`AgentSchedule`** — the join row assigning an agent to a schedule (unique on
  `agentId`, since an agent can only have one active schedule at a time).

All foreign keys cascade on delete: deleting a schedule removes its days and
unassigns (but does not delete) its agents; deleting an agent removes its assignment.

## Business-Hours Calculation

The engine (`backend/src/domain/business-hours/calculator.ts`) is **interval-based**,
not minute-by-minute — its cost scales with the number of *days* a ticket spans, not the
number of minutes. For each calendar day (in the schedule's own timezone) touched by the
ticket's `[startTime, endTime)` interval, it:

1. Looks up that day's configured working hours.
2. Builds the day's working interval, anchored to that specific calendar day's start.
   An overnight shift (`startTime >= endTime`, e.g. `"22:00"`–`"06:00"`) is represented as
   one interval spanning into the next calendar day using `DateTime#plus({ days: 1 })`
   (never literal `+ 24 hours`), so DST transitions on the following day are handled
   correctly by Luxon automatically, and the shift is never double-counted against the
   next day's own separately configured hours.
3. Intersects that working interval with the ticket's interval and sums the overlap.

Everything is computed by converting the ticket's timestamps into the *schedule's* IANA
timezone first (`DateTime#setZone`), so "what day is it, and was the agent working" is
always answered correctly relative to the agent's own clock — including on the exact day
a DST transition occurs.

This function has zero dependency on Express or the ORM — it takes plain data in and
returns plain data out, so `backend/tests/domain/business-hours.test.ts` unit-tests it
directly, covering same-day/before/after/boundary cases, weekends, multi-day tickets,
overnight shifts (including the "don't double count into the next day" case), timezone
conversion, DST spring-forward/fall-back, zero-business-time tickets, and invalid ranges.

## API Reference

> **Interactive docs:** the backend serves a full OpenAPI 3.0 spec via Swagger UI at
> [http://localhost:3000/api-docs](http://localhost:3000/api-docs) (raw JSON at
> `/api-docs.json`, e.g. for importing into Postman/Insomnia) whenever it's running —
> every endpoint below, its request/response schemas, and every error code are
> documented there, defined in `backend/src/config/swagger.ts`.

All responses are JSON, wrapped as:

```jsonc
// Success
{ "success": true, "data": { /* ... */ } }

// Error
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "..." } }
```

### Agents

| Method | Path | Description |
|---|---|---|
| GET | `/api/agents` | List all agents, each with their assigned schedule summary (or `null`) |
| POST | `/api/agents` | Create an agent (`name`, `email`) |
| GET | `/api/agents/:id` | Get a single agent |
| PUT | `/api/agents/:id` | Update an agent's `name`/`email` |
| DELETE | `/api/agents/:id` | Delete an agent |
| PUT | `/api/agents/:id/schedule` | Assign (`{ "scheduleId": 1 }`) or unassign (`{ "scheduleId": null }`) a schedule |

### Schedules

| Method | Path | Description |
|---|---|---|
| GET | `/api/schedules` | List all schedules with their 7 days and assigned agents |
| POST | `/api/schedules` | Create a schedule (`name`, `timezone`, `days`: exactly 7 entries) |
| GET | `/api/schedules/:id` | Get a single schedule |
| PUT | `/api/schedules/:id` | Update a schedule (replaces its `days` atomically if provided) |
| DELETE | `/api/schedules/:id` | Delete a schedule (unassigns its agents) |

A schedule's `days` array must contain exactly 7 entries — one per `dayOfWeek` (`0`–`6`,
no duplicates) — each with `startTime`/`endTime` as `"HH:mm"` and an `isWorkingDay`
boolean.

### Reports

| Method | Path | Description |
|---|---|---|
| POST | `/api/reports/resolution-time` | Calculate business hours for every agent between `startTime` and `endTime` (ISO 8601) |

```jsonc
// Request
{ "startTime": "2026-08-01T00:00:00.000Z", "endTime": "2026-08-08T00:00:00.000Z" }

// Response (data)
{
  "startTime": "2026-08-01T00:00:00.000Z",
  "endTime": "2026-08-08T00:00:00.000Z",
  "results": [
    { "agentId": 1, "agentName": "Alice", "scheduleName": "India Support",
      "businessMinutes": 2700, "businessHours": 45 }
  ]
}
```

Agents with no assigned schedule are excluded from `results` (there's nothing to
calculate against). `endTime` must be strictly after `startTime`, and both must be valid
ISO 8601 timestamps — this is validated with Luxon (`DateTime.fromISO(..., { setZone: true })`)
before anything is queried.

### Error Codes

`VALIDATION_ERROR`, `INVALID_DATE_RANGE`, `AGENT_NOT_FOUND`, `SCHEDULE_NOT_FOUND`,
`DUPLICATE_EMAIL`, `DUPLICATE_DAY`, `CONFLICT`, `INTERNAL_ERROR` — see
`backend/src/utils/AppError.ts` and `backend/src/middleware/errorHandler.ts` (which also
translates raw database errors like unique-constraint violations into this same shape, so
the API never leaks a database error to the client).

## Frontend Screens

- **`/schedules` — Schedule Configuration.** List, create, edit, and delete schedules;
  configure each of the 7 days' working hours independently; assign/unassign agents to a
  schedule from the same form (with a warning when an agent is currently on a different
  schedule, since an agent can only be on one active schedule at a time).
- **`/reports` — Resolution Time Report.** Enter a ticket's start/end time and see a
  per-agent breakdown of business hours/minutes spent, computed against each agent's
  actual schedule.

Both screens handle loading, error (with the real backend error message surfaced), empty,
and success states, and are backed by React Query for server-state caching and mutation
invalidation.

## Testing

```bash
# Backend — 60 tests: 27 domain unit tests + 33 Supertest integration tests
cd backend
npm test

# Frontend — Vitest + React Testing Library
cd frontend
npm test
```

The backend integration tests run against a separate `richpanel_test` database
(configured via `backend/.env.test`) so they never touch your development data; create
it once with `mysql -u root -p -e "CREATE DATABASE richpanel_test;"` and run
`npm run test:migrate` inside `backend/` to apply the schema to it before the first test
run.

## Design Decisions & Trade-offs

- **Interval-based calculation, not minute-iteration.** Scales with days spanned, not
  ticket duration — a ticket open for a year costs the same as one open for a day, given
  the same schedule complexity.
- **The domain layer never imports Express or the ORM.** `ScheduleDefinition` is a plain
  object; the service layer is the only place that maps a query result into it. This keeps
  the hardest logic in the codebase trivially unit-testable and reusable, independent of
  whatever persistence layer sits behind the repositories.
- **One active schedule per agent**, enforced with a unique constraint on
  `AgentSchedule.agentId` — matches the assignment's stated behavior and keeps resolution
  time calculation unambiguous (no "which schedule wins" question).
- **`schedule_days` are fully replaced (not diffed) on update**, inside a single database
  transaction — simpler and less error-prone than trying to diff 7 rows, and the atomicity
  guarantee means a client never sees a schedule with a partial set of days.
- **Hand-written TypeORM migrations, `synchronize` always off.** Schema changes only ever
  come from a reviewed, version-controlled migration file, never from auto-sync — so what's
  in the database always matches code that's been read and committed.
- **No date library on the frontend.** The only timestamp conversion needed client-side
  is `datetime-local` input ↔ ISO string, which native `Date` handles correctly; adding
  Luxon to the frontend bundle for that alone wasn't justified. All *business-hours* math
  stays server-side in the one Luxon-powered engine.
