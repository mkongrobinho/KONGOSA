# Testing

Every feature ships with at least one test, and `npm test` must pass before a phase is called done. Real devices are part of the plan: voice notes, install, push, offline and calls behave differently on phones than in a desktop browser.

## Test pyramid

| Level | What to cover | Tools |
| --- | --- | --- |
| Unit | Password hashing, token checks, validation schemas, outbox ordering, platform flag, message merge and de-duplication | Vitest |
| API | Register, login, wrong password, create direct and group chat, history `before` and `after`, upload limits, membership checks | Supertest against a test database |
| WebSocket | Two clients send and receive, clientId echo, idempotent resend, non-members refused, delivered and read events, rate limit | `ws` client in a test script |
| Browser | Sign-up to first message, reconnect, offline outbox on a phone profile, offline screen on a desktop profile | Playwright |
| Manual on real devices | Install, push, voice notes, calls across two networks | Your own phones |

## Test database

Use a separate PostgreSQL database. Reset it between test files (truncate tables or recreate the schema). Never run tests against production or development data.

## Must-have cases by phase

| Phase | Cases |
| --- | --- |
| 1 Foundations | Register, duplicate username, login, wrong password, validation errors |
| 2 Core messaging | Membership checks, history paging, reconnect, same `clientId` twice stores one message, pending replaced by saved message |
| 3 Groups and presence | Group create and leave, three-user fan-out, delivered and read watermarks, presence on first and last socket |
| 4 Media | Upload size limit, rejected `file.url` outside `/uploads/`, non-media forced to download, voice note round trip |
| 5 PWA, offline, push | Mobile: shell opens offline, outbox flush in order, no duplicates after kill and relaunch. PC: offline screen, no IndexedDB writes, composer disabled. Push sent only when no socket is open; 410 removes the subscription |
| 6 Calls | Signal relay only between users who share a chat, busy, reject, no answer, TURN credentials expire |
| 7 Hardening | Rate limits, security headers, health endpoint, backup and restore |

## Device matrix

| Device | Browser | Check |
| --- | --- | --- |
| Android (recent) | Chrome, installed | Offline, push, voice note, call |
| Android (older, low memory) | Chrome | Performance, blur off, offline |
| iPhone (current iOS) | Safari, then Home Screen app | Install hint, push after install, voice note (mp4), offline, call |
| iPad | Safari / Home Screen | Layout, offline on |
| Windows | Chrome, Edge | Install window, offline screen, shortcuts, call |
| macOS | Chrome, Safari | Install or Add to Dock, offline screen, call |
| Linux | Chrome | Basic flow |

## Network conditions

Test on a throttled slow 3G profile, with packet loss, and by switching airplane mode on and off mid-send. Uploads should resume or retry; messages must never duplicate.

## Definition of done for tests

- All tests pass locally and in CI.
- New code has tests; bugs get a regression test.
- No flaky tests left in the suite.
- A manual pass on at least one Android and one iOS device before launch.
