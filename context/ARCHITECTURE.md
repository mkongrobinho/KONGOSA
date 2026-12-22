# Architecture

## Components

```text
Browser (PWA on phone or PC)
  ├─ UI (React)            chat list, conversation, calls, settings
  ├─ API client            REST over HTTPS
  ├─ Live client           one WebSocket (wss) for messages, presence, call signals
  └─ Service worker        app shell cache (mobile), push handling, install support

Node.js server (one process to start)
  ├─ REST API (Express)    auth, users, chats, history, uploads, push keys
  ├─ WebSocket server (ws) token auth, message fan-out, presence, call signalling
  ├─ Push sender           web-push, called when a recipient has no open socket
  └─ Static hosting        serves client/dist and /uploads

PostgreSQL                 users, chats, members, messages, push subscriptions
File storage               local disk in development, S3-compatible bucket in production
coturn                     TURN/STUN relay for calls
```

## Rules of the design

1. The server saves a message to PostgreSQL first, then fans it out. A crash can never show a message that was not stored.
2. Only the server touches the database, file storage and the push service.
3. The WebSocket carries only small JSON events. Files go over REST first, then a message points to the uploaded file.
4. Call media never goes through the Node.js server; only signalling does.
5. Device-specific behaviour (offline on mobile only) is decided once at start-up by a platform flag in the client, not scattered through the code.

## Main flows

### Send a message (online)

1. Client makes `clientId`, shows the bubble as pending.
2. Client sends `message` over the WebSocket.
3. Server checks membership, inserts the row (idempotent on `(sender_id, client_id)`), then sends `message` to every online member. The sender's copy carries the `clientId`.
4. Client replaces the pending bubble with the saved message.
5. Each recipient device sends `delivered`; when the chat is open it sends `read`. The server stores watermarks and tells the sender.
6. Members with no open socket get a web push.

### Send a message on mobile with no connection

1. Client saves the message to the outbox in IndexedDB and shows it with a clock icon.
2. On reconnect it fetches new history with `?after=<last id>`, then flushes the outbox in order (uploads first for files and voice notes).
3. The unique `(sender_id, client_id)` makes a retry safe.

### Receive while offline (store-and-forward)

The server keeps the message. When the device reconnects it asks for everything after its last message id, so nothing is missed or shown twice. A push notification tells the user something is waiting as soon as the device is online.

### Start a call

`invite` goes over the WebSocket to the callee (and as a push). After `accept`, the caller sends `offer`, the callee returns `answer`, both exchange `ice` candidates, and audio and video flow directly or through TURN. See `CALLS.md`.

## Repository layout

```text
client/
  public/                 manifest.webmanifest, icons, offline.html
  src/
    main.tsx, App.tsx
    platform/             isMobile flag, OFFLINE_ENABLED, install prompt
    api/                  REST client, types shared with the server contract
    live/                 WebSocket client, reconnect, event handlers
    store/                app state (chats, messages, presence, calls)
    offline/              IndexedDB, outbox, sync (mobile only)
    calls/                WebRTC logic and call screens
    components/           glass components
    screens/              Chats, Conversation, People, Profile, Call, Auth
    styles/tokens.css
  sw.ts                   service worker

server/
  src/
    index.ts, config.ts
    db/                   pool, queries, migrate runner
    auth/                 password hashing, JWT, middleware
    routes/               auth, me, users, chats, messages, upload, push, health
    ws/                   connection manager, event handlers, call relay
    push/                 web-push wrapper
    uploads/              multer setup, safe serving
    util/                 errors, logger, rate limits, validation
  migrations/             0001_init.sql, ...
  test/
```

## Technology notes

| Concern | Choice | Reason |
| --- | --- | --- |
| Validation | zod | One schema checks REST bodies and WebSocket events |
| Passwords | bcrypt, cost 10 or higher | Standard and simple |
| Auth tokens | JWT, 30 days, stored in memory plus a secure storage fallback | Same token for REST and WebSocket |
| Client state | Zustand | Small and works well outside React for the live client |
| Routing | React Router | Standard |
| Offline storage | `idb` over IndexedDB | Mobile only |
| Service worker | Workbox | App shell caching and update handling |
| Tests | Vitest, Supertest, Playwright | Unit, API and browser tests |

## Scaling later

One Node process handles thousands of sockets. To run several, add Redis pub/sub so a message reaches users connected to other processes, move uploads to object storage, and put the processes behind a load balancer with sticky WebSocket connections.
