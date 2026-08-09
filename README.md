# Richpanel — Resolution Time Reporting

> Full-stack application for calculating agent business-hours resolution time. This README is being built up across implementation phases and will be completed in full during the final review phase.

## Status

Project scaffolding (Phase 1) is complete. See `AI_TRANSCRIPT.md` for the development log.

## Quick Start (placeholder — finalized in later phase)

```bash
# Backend
cd backend
cp .env.example .env
npm install
npm run prisma:migrate
npm run prisma:seed
npm run dev

# Frontend
cd frontend
cp .env.example .env
npm install
npm run dev
```

Backend runs on port `3000`, frontend on port `5173`, MySQL on port `3306`.

## Docker

MySQL is expected to run natively on the host (not in Docker) on port `3306` with the
`richpanel` database and credentials from `backend/.env` already set up — only the
backend and frontend are containerized. The backend uses `network_mode: host` so it
can reach MySQL on `127.0.0.1:3306`.

```bash
# Build and start backend + frontend (runs migrations + seed on startup)
docker-compose up --build

# Or run in the background
docker-compose up -d --build

# View logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Stop and remove containers
docker-compose down
```
