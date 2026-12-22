# Backend

Node.js (current LTS), Express, `ws`, PostgreSQL, TypeScript. Contracts: `API.md` and `DATABASE.md`.

## Modules

| Module | Responsibility |
| --- | --- |
| `config.ts` | Reads and validates environment variables at start-up; refuses to start in production without `JWT_SECRET` |
| `db/` | Connection pool, query functions, migration runner |
| `auth/` | bcrypt hashing, JWT sign and verify, Express middleware |
| `routes/` | One file per resource: auth, me, users, chats, messages, upload, push, health |
| `ws/` | Upgrade handler, connection registry, event handlers, call relay |
| `push/` | `web-push` wrapper that also removes expired subscriptions |
| `uploads/` | `multer` storage, random filenames, safe static serving |
| `util/` | Typed errors, logger, rate limiters, zod schemas |

## Configuration

| Variable | Purpose |
| --- | --- |
| `PORT` | HTTP port, default 3000 |
| `DATABASE_URL` | PostgreSQL connection string |
| `JWT_SECRET` | Long random string; required in production |
| `JWT_EXPIRES_IN` | Default `30d` |
| `UPLOAD_DIR` | Local upload folder (development) |
| `MAX_UPLOAD_MB` | Default 25 |
| `S3_ENDPOINT`, `S3_BUCKET`, `S3_KEY`, `S3_SECRET` | Object storage (production, optional) |
| `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT` | Web push |
| `TURN_URLS`, `TURN_SECRET` | TURN relay address and shared secret for short-lived credentials |
| `CORS_ORIGIN` | Allowed origin in production |

## Request handling rules

1. Validate every body, query and WebSocket event with zod. Reject unknown shapes with `validation`.
2. Authenticate first, authorise second: after the token check, confirm chat membership before touching chat data.
3. Use one error type that carries `status` and `code`; one error handler turns it into the JSON error shape. Never leak stack traces or SQL errors.
4. Use parameterised queries only.

## Authentication

- Register: lower-case the username, hash the password with bcrypt (cost 10 or higher), insert, return a JWT.
- Login: same error and similar timing for unknown user and wrong password.
- JWT payload: `sub` (user id) and `username`. Verify on every REST call and on the WebSocket upgrade.
- Logout is client-side (forget the token) plus `DELETE /api/push/subscribe`.

## WebSocket server

- `noServer` mode; handle `upgrade`, verify `?token=`, attach `ws.user`.
- Keep `Map<userId, Set<WebSocket>>`. A user can have several sockets.
- On first socket for a user, send `presence online` to their contacts; on last socket closing, send `presence offline`.
- Heartbeat: ping every 30 seconds; terminate sockets that did not pong.
- `maxPayload` of 256 KB.
- Handlers per event type: `message`, `delivered`, `read`, `typing`, `call:signal`. Each one checks membership (or shared-chat for calls) and rate limits.
- `message`: validate, check membership, insert idempotently, fan out to online members, push to members with no socket, advance the sender's own watermarks.

## Uploads

- `POST /api/upload`: authenticated, one file, size limit, random 128-bit hex filename plus a sanitised extension.
- Serve `/uploads` with `X-Content-Type-Options: nosniff`. Serve only image and audio types inline; force `Content-Disposition: attachment` for everything else so uploaded HTML or scripts never run on your origin.
- A message may only reference URLs that start with `/uploads/`.
- Production: store in an S3-compatible bucket and serve through a CDN; keep the same URL shape through a redirect or proxy.

## Push

See `PUSH.md`. Send only when the recipient has no open socket. Delete a subscription when the push service answers 404 or 410.

## Calls

See `CALLS.md`. The server relays `call:signal` between users who share a chat and issues short-lived TURN credentials.

## Rate limits (starting values)

| Target | Limit |
| --- | --- |
| Login | 10 per minute per IP |
| Register | 5 per hour per IP |
| Upload | 20 per minute per user |
| WebSocket messages | 30 per 10 seconds per socket |
| User search | 30 per minute per user |

## Logging and health

- Structured JSON logs with request id, user id, route, status and duration. Never log passwords, tokens, message bodies or push payloads.
- `GET /api/health` checks the database. Add metrics for connected sockets and messages per minute.

## Task checklist

- [ ] Project skeleton, config validation, logger, error handler
- [ ] Migration runner and `0001_init.sql`
- [ ] Register, login, `/api/me`, `/api/users`
- [ ] Chats: create direct and group, list, leave
- [ ] History with `before` and `after`
- [ ] WebSocket: auth, registry, heartbeat, presence
- [ ] `message` with idempotency, `delivered`, `read`, `typing`
- [ ] Uploads with safe serving
- [ ] Web push sender and subscription endpoints
- [ ] Call relay and TURN credentials
- [ ] Rate limits and input validation everywhere
- [ ] Tests: unit, API, WebSocket (see `TESTING.md`)
- [ ] Dockerfile and production config (see `DEPLOYMENT.md`)
