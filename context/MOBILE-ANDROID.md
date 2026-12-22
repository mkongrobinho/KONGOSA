# Mobile: Android

KONGOSA reaches Android as a PWA installed from Chrome (or another Chromium browser). It is not a native app in the MVP. All offline features are on.

Platform support changes. Re-check the points below against current Chrome and Android documentation before relying on them.

## Install

- Chrome shows an install prompt when the manifest, service worker and HTTPS are in place. Capture `beforeinstallprompt`, keep the event, and show your own **Install** button (profile screen and a dismissible card).
- Installed, the app opens full-screen from the home screen with its own icon and splash.
- Provide a maskable icon (artwork inside the centre 80 percent) so it is not cropped on adaptive icon shapes.
- Manifest: `display: "standalone"`, `orientation: "portrait-primary"` (optional), theme colour `#070D1A`.

## Offline

- Full offline mode: app shell cache, IndexedDB, outbox. See `OFFLINE.md`.
- Chrome on Android also supports Background Sync, so a queued outbox can flush after the tab closes. Treat it as an optional extra; keep flush-on-open as the main path.
- Call `navigator.storage.persist()`.

## Push notifications

- Web push works in Chrome (installed or not). The browser's push service delivers it, so the app can be closed.
- Ask for permission only after a user tap on "Enable notifications".
- Battery saver and some manufacturers' power managers can delay or block background delivery. Add a help line in settings telling users to allow KONGOSA to run in the background if notifications are late.
- Use a `tag` per chat. Include `chatId` in the payload so tapping opens that chat. Use high urgency for call invites.
- Details in `PUSH.md`.

## Voice notes and media

- `MediaRecorder` records `audio/webm;codecs=opus` in Chrome. Use the first supported type from the list in `FRONTEND.md`.
- Microphone permission needs HTTPS. Show a clear prompt before the browser's.
- Image picker via `<input type="file" accept="image/*">`; add `capture` only for a dedicated camera button. Resize before upload.

## Calls

- `getUserMedia` for audio and video; HTTPS required.
- Mobile networks often block direct paths, so TURN is required (see `CALLS.md`).
- Switch to audio-only when the connection is weak.
- Handle app backgrounding during a call: keep the call and show a notification, or end it cleanly.

## UI on phones

- Single-pane layout under about 760 px, back button, support the system back gesture by pushing a history entry when a chat opens.
- `100dvh` for full-height screens; `env(safe-area-inset-bottom)` for gesture bars.
- Bottom tab bar (Chats, Calls, People, Profile); touch targets at least 44 px.
- Keep blur light on low-end phones; offer Reduce transparency and Low data mode.

## Updates

Network-first app shell so new versions arrive at once. When a new service worker is waiting, show "Update available, tap to refresh".

## Optional later: Play Store

A Trusted Web Activity can wrap the PWA for the Play Store without rewriting it. Out of scope for the MVP.

## Tests

- Chrome on a recent Android and on an older, low-memory device.
- Install from the browser; open from the home screen.
- Airplane mode: open, read, write three messages, reconnect, confirm they arrive once and in order.
- Close the app, send yourself a message from another device: push arrives; tapping opens the chat.
- Record a voice note and play it on a laptop.
- Video call between two phones on different mobile networks (needs TURN).
