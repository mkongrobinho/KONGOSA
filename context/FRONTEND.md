# Frontend

React 18, Vite, TypeScript, one responsive client for phones and computers. Contracts: `API.md`. Look: `DESIGN-SYSTEM.md`.

## Structure

See the layout in `ARCHITECTURE.md`. Keep three layers separate:

1. **api/** and **live/**: talk to the server. No React inside.
2. **store/**: the single source of truth (Zustand). The live client writes to it; screens read from it.
3. **screens/** and **components/**: render the store and send actions.

## Platform flag

`src/platform/index.ts` decides once at start-up whether the device is mobile and exports `OFFLINE_ENABLED`.

```ts
const ua = navigator.userAgent;
const isIpadOs = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
export const OFFLINE_ENABLED =
  Boolean((navigator as any).userAgentData?.mobile) ||
  /Android|iPhone|iPad|iPod/i.test(ua) ||
  isIpadOs;
```

- `OFFLINE_ENABLED = true`: open IndexedDB, create the outbox, use the app-shell cache, keep the composer enabled offline. See `OFFLINE.md`.
- `OFFLINE_ENABLED = false` (PC): do not open IndexedDB, keep messages in memory only, use a network-only service worker with a small offline page, and disable the composer while the WebSocket is down.
- This is a product rule, not a security boundary. Clear IndexedDB and caches on logout.

## State (Zustand)

| Slice | Holds |
| --- | --- |
| `session` | token, current user, ICE servers |
| `chats` | chat list with members, last message, unread count |
| `messages` | messages by chat id, including pending and failed ones |
| `presence` | online user ids, typing users per chat |
| `connection` | `online`, `connecting`, `offline`; drives the banner |
| `call` | call state machine (idle, ringing, connecting, live, ended) |
| `ui` | selected chat, Low data mode, reduced transparency |

## Live client

- Connects to `/ws?token=`, reconnects with growing delays (1, 2, 4 ... 15 seconds), and after each reconnect fetches the chat list and `?after=<last id>` for the open chat.
- Sends `message` with a new `clientId`; the bubble is `pending` until the server echoes the message with the same `clientId`.
- Sends `delivered` for the newest incoming message and `read` when the chat is open and the page is visible.
- Sends `typing` at most once every 3 seconds; clears remote typing after 5 seconds.
- Marks a message `failed` when the server returns `error` for its `clientId`, with a Retry action.

## Screens

| Screen | Contents |
| --- | --- |
| Auth | Sign up and log in |
| Chats | Search, filter chips (All, Unread, Groups), chat rows, offline banner, bottom tab bar on phones |
| Conversation | Header with call buttons, message list, composer (text, attach, voice note) |
| People | Search by username, start a chat, create a group |
| Profile | Display name, Low data mode, Reduce transparency, install, log out |
| Call | Incoming, outgoing and live call screens |

On phones one pane shows at a time with a back button and uses the browser history so the back gesture works. On PCs the chat list and conversation sit side by side.

## Components to build first

`GlassPanel`, `GlassButton`, `IconButton`, `Avatar` (initials), `ChatRow`, `MessageBubble` (text, image, file, voice note), `Composer`, `VoiceRecorder`, `StatusBanner`, `TabBar`, `Modal`, `Skeleton`, `Toast`.

## Media

- Images: resize on the device before upload (about 1280 px wide, JPEG about 70 percent); show a blurred preview first in Low data mode.
- Voice notes: `getUserMedia` and `MediaRecorder`; choose the first supported type from `audio/webm;codecs=opus`, `audio/mp4`, `audio/ogg`; low bitrate (about 24 kbps). Show timer, cancel and send.
- Files: show name, type and size; download on tap.

## Performance budget

- First-screen JavaScript under 200 KB compressed; lazy-load the call code, voice recorder and image tools.
- Virtualise long message lists.
- Blur only bars and panels, never every message; at most three blurred layers on screen.

## Accessibility

Real `<button>` and `<input>` elements, `aria-label` on icon-only buttons, visible focus, 4.5:1 text contrast, `prefers-reduced-motion` respected, status changes announced with `aria-live`.

## Task checklist

- [ ] Vite + React + TypeScript project, tokens, fonts self-hosted
- [ ] Platform flag, session, API client
- [ ] Auth screens
- [ ] Chat list and conversation (phone one-pane, PC two-pane)
- [ ] Live client with reconnect, pending and failed states
- [ ] Groups, typing, delivered and read ticks, presence
- [ ] Media: images, files, voice notes
- [ ] Service worker, manifest, install prompt (see `OFFLINE.md`, `DESKTOP.md`, `MOBILE-ANDROID.md`, `MOBILE-IOS.md`)
- [ ] Push subscription (see `PUSH.md`)
- [ ] Call screens and WebRTC (see `CALLS.md`)
- [ ] Settings: Low data mode, Reduce transparency
- [ ] Tests (see `TESTING.md`)
