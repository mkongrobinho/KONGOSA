# KONGOSA

KONGOSA is a real-time chat platform for phones and computers, delivered as one installable web app (PWA). Users chat one-to-one and in groups, send images, files and voice notes, get push notifications, and make voice and video calls. Phones keep working offline; PCs need a connection.

This folder is the documentation set for building it. It is written so a person or an AI agent can pick one file, read it in full, and build from it.

## Decisions already made

| Topic | Decision |
| --- | --- |
| Delivery | One PWA for Android, iPhone, iPad, Windows, macOS and Linux. No native store apps in the MVP |
| Client | React + Vite + TypeScript |
| Server | Node.js + Express + `ws`, TypeScript |
| Database | PostgreSQL 16 |
| Messaging | REST for accounts, history, uploads; one WebSocket for everything live |
| MVP features | 1-to-1 chat, groups, images, files, voice notes, push notifications, 1-to-1 voice and video calls |
| Offline | Mobile only: app opens offline, saved chats readable, messages written offline send later. PC is online-only |
| Look | Glass palette: deep navy, blurred colour orbs, frosted panels, mint accent |

## Reading order

1. `docs/PRODUCT.md` then `docs/ARCHITECTURE.md`
2. `docs/DATABASE.md` and `docs/API.md` (the contracts everything else depends on)
3. `docs/BACKEND.md` and `docs/FRONTEND.md`
4. `docs/DESIGN-SYSTEM.md` before any screen
5. Platform and feature files as the roadmap reaches them: `OFFLINE`, `DESKTOP`, `MOBILE-ANDROID`, `MOBILE-IOS`, `PUSH`, `CALLS`
6. `docs/SECURITY.md`, `docs/TESTING.md`, `docs/DEPLOYMENT.md` at every review and at launch
7. `docs/ROADMAP.md` for the phase tasks and ready-to-paste agent prompts

## Index

| File | What it is |
| --- | --- |
| `AGENTS.md` | Rules and definition of done for AI agents. Copy to the repo root (or `CLAUDE.md`) |
| `docs/PRODUCT.md` | Scope, out of scope, targets, glossary |
| `docs/ARCHITECTURE.md` | Components, main flows, repository layout |
| `docs/DATABASE.md` | Schema SQL, key queries, migrations, backups |
| `docs/API.md` | Complete REST and WebSocket contract |
| `docs/BACKEND.md` | Server modules, config, limits, task list |
| `docs/FRONTEND.md` | Client structure, state, components, task list |
| `docs/DESIGN-SYSTEM.md` | Glass tokens, components, screens, accessibility |
| `docs/OFFLINE.md` | Mobile offline: storage, outbox, sync |
| `docs/DESKTOP.md` | PC behaviour, shortcuts, installing, browser support |
| `docs/MOBILE-ANDROID.md` | Android behaviour, install, push, tests |
| `docs/MOBILE-IOS.md` | iPhone and iPad behaviour, limits, tests |
| `docs/PUSH.md` | Web push end to end |
| `docs/CALLS.md` | WebRTC calls, signalling, TURN |
| `docs/SECURITY.md` | Security checklist |
| `docs/TESTING.md` | Test plan and device matrix |
| `docs/DEPLOYMENT.md` | Docker Compose, HTTPS, coturn, backups |
| `docs/ROADMAP.md` | Seven phases with tasks and agent prompts |

## Repository layout

```text
kongosa/
  README.md
  AGENTS.md
  docker-compose.yml
  docs/                 this documentation set
  client/               React + Vite + TypeScript PWA
  server/               Node.js + Express + ws
    migrations/         numbered SQL files
```

## Conventions

- JSON fields are camelCase. Database columns are snake_case.
- Dates are ISO 8601 strings in UTC. Ids are UUIDs, except `messages.id`, which is a bigint that only ever increases.
- "MUST" and "MUST NOT" in these files are rules; anything else is a recommendation.
- Platform facts (browser and OS support) change. Re-check them against current documentation before relying on them, and note what you changed in the file.
