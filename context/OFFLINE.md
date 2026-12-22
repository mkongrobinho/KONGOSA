# Offline (mobile only)

Phones and tablets keep working without a connection. PCs do not: they behave like YouTube's web app (installable, but online-only) and keep no message history on the device, because PCs are often shared.

## What works offline

| Capability | Mobile | PC |
| --- | --- | --- |
| Open the app | Yes, from the cached app shell | No: offline screen with Retry |
| Read saved chats and messages | Yes, from IndexedDB | No |
| Write text, images, files, voice notes | Yes, queued in the outbox, sent in order on reconnect | No: composer disabled |
| Receive new messages | On reconnect (store-and-forward) | As soon as the page is online |
| Typing, online status, calls | No (need the live connection) | No |

No web app can receive a message with zero connectivity, because messages travel through the server. KONGOSA gets as close as possible: the server keeps every message and delivers it the moment the device gets any connection, and push tells the user it is waiting.

## Platform flag

`OFFLINE_ENABLED` is computed once at start-up (code in `FRONTEND.md`). When false: never open IndexedDB, never create the outbox, use a network-only service worker with a small offline page (still needed for installability), and disable the composer while the WebSocket is down. It is a product rule, not a security boundary.

## Storage (IndexedDB, via `idb`)

| Store | Key | Holds |
| --- | --- | --- |
| `chats` | chat id | Chat summary: members, last message, unread count |
| `messages` | `[chatId, id]` or `[chatId, clientId]` for pending | Latest 200 or so messages per chat |
| `outbox` | `clientId` | Unsent messages, including recorded audio and images as Blobs |
| `meta` | key | Last message id per chat, schema version |

- Call `navigator.storage.persist()` so the browser is less likely to evict the data.
- Cap the cache: keep recent messages per chat and drop old image and audio blobs first.
- On logout, clear IndexedDB and the caches.

## Reading offline

Render from IndexedDB first, then refresh from the server and update the store. The screen is never empty.

## Sending offline (outbox)

1. Make `clientId` (UUID). Save the message to `outbox` and show it with a clock icon.
2. If online, send immediately; if the socket is down, leave it queued.
3. On reconnect, flush the outbox in order. For files and voice notes, upload first (`POST /api/upload`), then send the `message` with the returned file info.
4. When the server echoes the message with the same `clientId`, remove it from the outbox and replace the pending bubble.
5. A message the server rejects permanently (validation) becomes `failed` with Retry and Delete.
6. Resending is safe because `(sender_id, client_id)` is unique on the server.

Optional: Background Sync can flush the outbox after the tab closes, but only on Chromium browsers (including Android). Keep the flush-on-open path as the main one.

## Receiving after reconnect

1. Socket opens, then fetch `GET /api/chats`.
2. For each chat with local messages, fetch `GET /api/chats/:id/messages?after=<last id>` until fewer than `limit` come back.
3. Send `delivered` for the newest message per chat; `read` only for the open chat.
4. Merge into IndexedDB and the store without duplicates (key on message id).

## Connection state and banner

Treat the WebSocket state as the truth for "online"; `navigator.onLine` can say online with no real internet. Show "Offline, messages send when you reconnect" on mobile. On PC show the offline screen.

## Service worker

| Platform | Strategy |
| --- | --- |
| Mobile | App shell (HTML, CSS, JavaScript, fonts, icons) cached, network-first so updates arrive at once, cache as fallback |
| PC | Network-only plus a small cached `offline.html` |
| Both | Never cache `/api`, `/uploads` or the WebSocket |

Change the cache name whenever the list of cached files changes.

## Lite-app habits for weak networks

- Small first load; lazy-load calls and the recorder.
- Resize images on the device; record voice at a low bitrate.
- Low data mode: blurred previews, download media only on tap, no blur effects.
- Chunked, resumable uploads where possible.
- Offer audio-only when a video call is weak.

## Tests

- Phone profile + DevTools Offline: the app opens, chats are readable, three messages written offline send once and in order after reconnecting.
- Desktop profile: the offline screen appears, nothing is written to IndexedDB, the composer is disabled.
- Real phone in airplane mode; throttle to slow 3G and check uploads resume.
- Kill the app mid-send and confirm no duplicate appears after relaunch.
