# KONGOSA

Installable chat web app (PWA) for phones and computers. This repo follows the spec in `context/`.

## Phase 1 (Foundations) status

Implemented: repo layout, Postgres docker compose, SQL migration runner + `0001_init.sql`, auth API (register/login/`/api/me`/`/api/health`), and React auth screens with glass tokens.

Not in Phase 1: chats, WebSocket, media, push, calls, offline/mobile sync.

## Prerequisites

- Node.js (current LTS)
- Docker (for PostgreSQL) or a local PostgreSQL 16

## Setup

```powershell
# 1) Start PostgreSQL
docker compose up -d db

# 2) Configure env
Copy-Item .env.example .env
# Edit .env as needed (JWT_SECRET required in production)

# 3) Install deps
cd server; npm install; cd ..
cd client; npm install; cd ..
```

Env loading: when you run server commands from `server/` (`npm run dev`, `npm run migrate`, `npm test`), the server config loads the repo-root `.env` (explicit path) and also falls back to a local `.env` if present. Keep real secrets only in `.env` (gitignored).

## Run (development)

```powershell
# Terminal 1 - server (runs migrations on start in dev)
cd server
npm run dev

# Terminal 2 - client
cd client
npm run dev
```

- Client: http://localhost:5173
- Server: http://localhost:3000
- Health: http://localhost:3000/api/health

## Database migrations

```powershell
cd server
npm run migrate
```

Migrations live in `server/migrations/` and are applied in filename order. Never edit an applied migration; add a new one.

## Tests / checks

Server tests use a **separate test database** (`DATABASE_URL_TEST` or the default test URL in `.env.example`/docs below). Never point tests at the dev database.

```powershell
# create test DB once (example)
# createdb kongosa_test  (or via psql/docker)

cd server
$env:DATABASE_URL_TEST="postgres://kongosa:kongosa_dev@localhost:5432/kongosa_test"
npm test
npm run typecheck
npm run lint

cd ../client
npm test
npm run typecheck
npm run lint
```

## Environment variables

See `.env.example` and `context/DEPLOYMENT.md`. Never commit secrets or print their values.

## HTTPS / deployment (Phase 1)

For phone testing, expose the dev server through an HTTPS tunnel (e.g. Cloudflare Tunnel or ngrok) so the PWA/secure context works on real devices. For production, use the Docker Compose + Caddy shape in `docker-compose.yml`/`context/DEPLOYMENT.md` behind a real domain with HTTPS. Set a real `JWT_SECRET` and `CORS_ORIGIN` in production.
