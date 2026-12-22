# KONGOSA agent brief

KONGOSA is an installable chat web app (PWA) for phones and computers. The documentation set in `docs/` is the spec. Read `README.md`, then only the files your task names.

## Stack

- Client: React + Vite + TypeScript (`client/`)
- Server: Node.js + Express + `ws`, TypeScript (`server/`)
- Database: PostgreSQL 16, plain SQL migrations (`server/migrations/`)
- Contracts: `docs/DATABASE.md` and `docs/API.md` are the source of truth. If code and contract disagree, fix the code, or change the contract first and say so.

## How to work

1. Work on one roadmap phase at a time (`docs/ROADMAP.md`). Do not start later phases.
2. Plan first: list the files you will create or change and any assumptions. Then code.
3. Write the failing test first when practical. Every feature gets at least one test.
4. Run `npm test` (and the type check and lint) before you stop. Do not report done with failures.
5. Finish with a short summary: what changed, how to try it, what is not done.
6. If something is unclear, ask one question; otherwise decide, and write the assumption in the summary.

## Rules that must never be broken

- MUST check on the server that the user belongs to the chat for every message, read, delivered, typing, history and call-signal request.
- MUST render message text as plain text. Never `dangerouslySetInnerHTML`, never `innerHTML`.
- MUST use parameterised SQL only. No string-built queries.
- MUST read secrets from environment variables. Never commit secrets or default passwords.
- MUST use the design tokens in `client/src/styles/tokens.css`. No hard-coded colours.
- MUST make every outgoing message idempotent with a `clientId` (UUID) and the unique `(sender_id, client_id)` constraint.
- MUST keep the platform rule: offline features (IndexedDB, outbox, offline app shell) run on mobile devices only. On PCs the service worker is network-only and the composer is disabled while disconnected.
- MUST NOT cache `/api`, `/uploads` or the WebSocket in the service worker.
- MUST NOT add a dependency without saying why in the summary.
- MUST NOT log passwords, tokens, message bodies or push payloads.

## Definition of done (every task)

- Works at 390 px and 1280 px wide, with loading, empty, error, pending and offline states where relevant.
- Touch targets are at least 44 px; icon-only buttons have an `aria-label`; text contrast is 4.5:1 or better.
- Tests pass; no new type errors or lint warnings.
- Docs updated if a contract, table, env variable or behaviour changed.

## Commands (adjust to the repository)

```text
docker compose up -d db        start PostgreSQL
npm run dev                    run in client/ and in server/
npm run migrate                run in server/
npm test                       run in client/ and in server/
npm run typecheck && npm run lint
```

## Environment variables

See `docs/DEPLOYMENT.md`. Never print their values.
