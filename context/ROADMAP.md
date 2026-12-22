# Roadmap and agent prompts

Seven phases, each ending with something you can demo on a real phone. Rough effort: 9 to 13 weeks for a team of two or three; an AI agent drafts the code and you spend your time on review and real-device testing. Estimates are guidance, not promises.

## How to run a phase with an AI agent

1. Start a fresh session with only `AGENTS.md` and the files the phase names.
2. Ask for a short plan and the files it will touch; approve or correct it.
3. Let it build and run the tests; read its summary.
4. Try the result on a real phone (through a tunnel) and on a laptop.
5. Run the review prompt at the bottom, fix what it finds, and commit.

Keep tasks small: one feature per prompt, a commit after each. Edit the docs first when a decision changes, then prompt.

## Phase 1: Foundations (about 1 week)

Read: `ARCHITECTURE.md`, `DATABASE.md`, `API.md` (auth), `BACKEND.md`, `DEPLOYMENT.md`, `DESIGN-SYSTEM.md`.

- [ ] Repository layout, `docker-compose.yml` with PostgreSQL
- [ ] Migration runner and `0001_init.sql`
- [ ] Register, login, `/api/me`, validation, error handler
- [ ] Client project, tokens, self-hosted fonts, auth screens
- [ ] Deployed over HTTPS

Done when: you can create an account and log in from a phone and a laptop on the deployed URL, and tests cover register, login and a wrong password.

```text
Phase 1: Foundations. Read AGENTS.md and docs/ARCHITECTURE.md, DATABASE.md, API.md (auth), BACKEND.md and DESIGN-SYSTEM.md.
Build the repo layout, docker-compose with PostgreSQL, the migration runner and 0001_init.sql, register and login (bcrypt, JWT), /api/me, and a React sign-up and login screen using the glass tokens.
Done when: I can sign up and log in from a phone and a laptop, and tests cover register, login and a wrong password.
```

## Phase 2: Core messaging (1 to 2 weeks)

Read: `API.md`, `DATABASE.md`, `BACKEND.md`, `FRONTEND.md`, `DESIGN-SYSTEM.md`, `DESKTOP.md`.

- [ ] Users search, direct chats, chat list with unread counts, history with `before` and `after`
- [ ] WebSocket auth, registry, heartbeat; `message` with `clientId` idempotency
- [ ] Chat list and conversation screens (phone one-pane, PC two-pane)
- [ ] Reconnect with backoff; pending and failed states with Retry

Done when: two devices chat in real time and a refresh keeps the history; tests cover membership checks and a repeated `clientId` storing one message.

```text
Phase 2: Core messaging. Read AGENTS.md and docs/API.md, DATABASE.md, BACKEND.md, FRONTEND.md, DESIGN-SYSTEM.md, DESKTOP.md.
Build user search, direct chats, the chat list with unread counts, history paging by id, the WebSocket server with token auth, the message event with clientId idempotency, the chat screens from the Glass UI (one pane on phones, two panes on desktop), reconnect with backoff, and pending and failed message states.
Done when: two devices chat in real time and a refresh keeps the history; tests cover membership checks and a repeated clientId.
```

## Phase 3: Groups and presence (about 1 week)

Read: `API.md`, `DATABASE.md`, `BACKEND.md`, `FRONTEND.md`.

- [ ] Create group (name, members), leave group
- [ ] `typing`, `delivered`, `read` with watermarks; ticks in the UI
- [ ] Presence on first and last socket

Done when: three users talk in one group and see read ticks; tests cover rejecting non-members.

```text
Phase 3: Groups and presence. Read AGENTS.md and docs/API.md, DATABASE.md, BACKEND.md, FRONTEND.md.
Build group creation with members and leaving a group, the typing indicator, delivered and read watermarks with ticks in the UI, and online status.
Done when: three users talk in one group and see read ticks; tests cover rejecting non-members.
```

## Phase 4: Media (about 1 week)

Read: `API.md` (upload), `BACKEND.md` (uploads), `FRONTEND.md` (media), `MOBILE-ANDROID.md`, `MOBILE-IOS.md`, `OFFLINE.md` (weak networks).

- [ ] Upload endpoint with limits and safe serving
- [ ] Image and file messages; image resizing before upload
- [ ] Voice-note recorder and player (webm and mp4)

Done when: a voice note recorded on a phone plays on a laptop; tests cover the upload limit and rejected file URLs.

```text
Phase 4: Media. Read AGENTS.md and docs/API.md, BACKEND.md, FRONTEND.md, MOBILE-ANDROID.md, MOBILE-IOS.md, OFFLINE.md.
Build the upload endpoint with a size limit and random filenames, image and file messages, image resizing on the phone before upload, the voice-note recorder (timer, cancel, send) and player, and safe serving of uploads.
Done when: a voice note recorded on a phone plays on a laptop; tests cover the upload limit and rejected file URLs.
```

## Phase 5: PWA, offline and push (1 to 2 weeks)

Read: `OFFLINE.md`, `DESKTOP.md`, `MOBILE-ANDROID.md`, `MOBILE-IOS.md`, `PUSH.md`, `FRONTEND.md`.

- [ ] Manifest, icons, install prompt (Android, desktop) and iOS install hint
- [ ] Platform flag `OFFLINE_ENABLED`
- [ ] Mobile: app shell cache, IndexedDB, outbox, history sync, offline banner
- [ ] PC: network-only service worker, offline screen, composer disabled while disconnected
- [ ] Web push with VAPID; notification click opens the chat

Done when: a message written in airplane mode on a phone sends once, in order, when the connection returns; an installed Android app shows a push for a new message; on a PC nothing is written to IndexedDB and the composer is disabled while offline.

```text
Phase 5: PWA, offline and push. Read AGENTS.md and docs/OFFLINE.md, DESKTOP.md, MOBILE-ANDROID.md, MOBILE-IOS.md, PUSH.md, FRONTEND.md.
Build the manifest and icons, the OFFLINE_ENABLED platform flag (offline is for mobile only; on a PC use a network-only service worker with an offline page and disable the composer while disconnected). On mobile build the app-shell cache, the IndexedDB store (chats, messages, outbox), the outbox that flushes on reconnect, history sync with ?after=<last id>, the offline banner and the install prompt (with the iOS hint), and web push with VAPID where a notification click opens the chat.
Done when: a message written in airplane mode on a phone sends once, in order, when the connection returns, an installed Android app shows a push for a new message, and on a PC nothing is stored in IndexedDB.
```

## Phase 6: Calls (1 to 2 weeks)

Read: `CALLS.md`, `API.md` (signals), `DEPLOYMENT.md` (coturn), `MOBILE-IOS.md`, `MOBILE-ANDROID.md`.

- [ ] `call:signal` relay with the shared-chat check
- [ ] Invite, accept, reject, offer, answer, ice, end; incoming call screen
- [ ] Mute, camera toggle, flip, audio-only fallback
- [ ] Short-lived TURN credentials; coturn in docker-compose

Done when: a video call connects between two phones on different mobile networks.

```text
Phase 6: Calls. Read AGENTS.md and docs/CALLS.md, API.md, DEPLOYMENT.md, MOBILE-ANDROID.md, MOBILE-IOS.md.
Build the call:signal relay (only between users who share a chat), the invite, accept, reject, offer, answer, ice and end flow, the incoming-call screen, mute, camera toggle, audio-only fallback, short-lived TURN credentials and coturn in docker-compose.
Done when: a video call connects between two phones on different mobile networks.
```

## Phase 7: Hardening and launch (1 to 2 weeks)

Read: `SECURITY.md`, `TESTING.md`, `DEPLOYMENT.md`.

- [ ] Rate limits, headers, security checklist walked through
- [ ] Missing tests, error logging, health endpoint
- [ ] Production Docker setup with HTTPS; daily backups and a tested restore
- [ ] Privacy policy and terms; closed beta of at least 20 users for a week

Done when: the release checklist in `DEPLOYMENT.md` is fully ticked.

```text
Phase 7: Hardening and launch. Read AGENTS.md and docs/SECURITY.md, TESTING.md, DEPLOYMENT.md.
Add rate limits, check every endpoint against the security checklist, write the missing tests, add error logging and a health endpoint, a production Docker setup with HTTPS, and a daily database backup script. Then walk the release checklist in DEPLOYMENT.md and report each item as done, failed or needs me.
```

## Review prompt (after every phase)

```text
Review the work you just did as a strict security and quality reviewer. Check it against docs/SECURITY.md, the contracts in docs/API.md and docs/DATABASE.md, and this phase's "Done when" line. List the problems by severity and fix the serious ones.
```

## What you still do yourself

- Review security-sensitive code (login, membership checks, uploads); run the app; do not merge what you have not run.
- Create the keys and servers: VAPID keys, the TURN server and its secret, the domain with HTTPS, production secrets.
- Test calls across two mobile networks and push on an installed Android app and an iOS Home Screen app.
