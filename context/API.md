# API contract

REST under `/api` and one WebSocket at `/ws`. JSON everywhere. Field names are camelCase. This file is the source of truth; change it before changing code.

## Conventions

- Authentication: `Authorization: Bearer <JWT>` on every REST call except register, login, push key and health.
- Errors over REST: `{ "error": { "code": "string", "message": "text for people" } }` with status 400, 401, 403, 404, 409, 413 or 429.
- Ids are UUIDs, except `message.id`, which is a number.
- Times are ISO 8601 UTC strings.
- Text limits: username 3 to 24 characters (`a-z`, `0-9`, `_`), display name 1 to 40, password at least 8, message body at most 4000, group name 1 to 60.

## Shared objects

```ts
type User = { id: string; username: string; displayName: string };

type FileInfo = { url: string; name: string; mime: string };

type Message = {
  id: number;
  chatId: string;
  senderId: string;
  clientId: string;               // UUID made by the sender's device
  kind: 'text' | 'image' | 'file' | 'audio';
  body: string | null;
  file: FileInfo | null;
  createdAt: string;
};

type Member = User & { lastReadId: number; lastDeliveredId: number };

type Chat = {
  id: string;
  type: 'direct' | 'group';
  name: string | null;            // groups only
  members: Member[];
  lastMessage: Pick<Message, 'id' | 'kind' | 'body' | 'senderId' | 'createdAt'> | null;
  unread: number;
};
```

## REST

### POST /api/auth/register

Body: `{ username, displayName, password }` → 201 `{ token, user }`.
Errors: `validation` (400), `username_taken` (409).

### POST /api/auth/login

Body: `{ username, password }` → 200 `{ token, user }`.
Errors: `invalid_credentials` (401, same message for unknown user and wrong password), `rate_limited` (429).

### GET /api/me

→ `{ user, iceServers }`. `iceServers` includes short-lived TURN credentials (see `CALLS.md`).

### PATCH /api/me

Body: `{ displayName }` → `{ user }`.

### GET /api/users?q=

`q` at least 2 characters. Matches username or display name, excludes the caller, at most 20 results → `{ users: User[] }`.

### GET /api/chats

→ `{ chats: Chat[] }`, newest activity first.

### POST /api/chats

- Direct: `{ type: "direct", userId }` → `{ chat }`. Returns the existing chat if the pair already has one.
- Group: `{ type: "group", name, memberIds }` → 201 `{ chat }`. `memberIds` must contain at least one other user; the caller becomes admin.

Errors: `validation`, `user_not_found` (404).

### POST /api/chats/:id/leave

Groups only → `{ ok: true }`. `not_a_member` (403), `not_a_group` (400).

### GET /api/chats/:id/messages

Query: `before=<message id>` for older, `after=<message id>` for newer (use only one), `limit` default 50, maximum 100.
→ `{ messages: Message[] }` in ascending id order. `not_a_member` (403).

### POST /api/upload

`multipart/form-data` with one field `file`. Maximum size from `MAX_UPLOAD_MB` (default 25).
→ `{ url, name, mime, size }` where `url` starts with `/uploads/`. `file_too_large` (413).

### GET /api/push/key

→ `{ enabled: boolean, publicKey: string | null }`.

### POST /api/push/subscribe

Body: `{ subscription }` (the browser's `PushSubscription` JSON) → `{ ok: true }`.

### DELETE /api/push/subscribe

Body: `{ endpoint }` → `{ ok: true }`. Call on logout.

### GET /api/health

→ `{ status: "ok" }`, and 503 if the database cannot be reached.

## WebSocket

URL: `wss://<host>/ws?token=<JWT>`. The server verifies the token during the upgrade and rejects it with 401 if invalid. Do not log query strings. Every frame is one JSON object with a `type`.

### Client to server

| type | Fields | Notes |
| --- | --- | --- |
| `message` | `chatId`, `clientId`, `kind`, `body?`, `file?` | `file` is `{ url, name, mime }` from `/api/upload`; url must start with `/uploads/` |
| `delivered` | `chatId`, `messageId` | Send for the newest message received |
| `read` | `chatId`, `messageId` | Send when the chat is open and visible |
| `typing` | `chatId` | Send at most once every 3 seconds |
| `call:signal` | `to`, `callId`, `signal` | Only between users who share a chat |

### Server to client

| type | Fields | Notes |
| --- | --- | --- |
| `ready` | `onlineUserIds`, `iceServers` | Once after connecting |
| `message` | `message`, `clientId?` | `clientId` is present only for the sender's own copy |
| `delivered` | `chatId`, `userId`, `messageId` | |
| `read` | `chatId`, `userId`, `messageId` | |
| `typing` | `chatId`, `userId` | Client clears it after 5 seconds |
| `presence` | `userId`, `online` | |
| `call:signal` | `from`, `callId`, `signal` | |
| `error` | `code`, `message`, `clientId?` | `not_a_member`, `validation`, `rate_limited`, `server_error` |

### Call signal payloads

```ts
type Signal =
  | { type: 'invite'; video: boolean }
  | { type: 'accept' }
  | { type: 'reject'; reason?: 'declined' | 'busy' }
  | { type: 'offer'; sdp: string }
  | { type: 'answer'; sdp: string }
  | { type: 'ice'; candidate: RTCIceCandidateInit }
  | { type: 'end' }
  | { type: 'unavailable' };   // sent by the server when the callee is offline
```

### Behaviour rules

- The server saves a message before sending it to anyone.
- Resending the same `(senderId, clientId)` returns the stored message and sends no duplicate to other members.
- A socket that does not answer a ping within about 30 seconds is closed.
- Clients reconnect with growing delays (1, 2, 4 ... up to 15 seconds), then call `GET /api/chats` and `GET /api/chats/:id/messages?after=<last id>` for each open chat.
- One user may have several sockets (phone and laptop). Events go to all of them.
- Rate limits: 30 messages per 10 seconds per socket; exceeding returns `error` with `rate_limited`.
