# Mobile: iPhone and iPad

KONGOSA reaches iOS and iPadOS as a PWA added to the Home Screen from Safari. It is not a native app in the MVP. All offline features are on (iPadOS counts as mobile for the offline rule).

iOS support for web apps changes between versions. Re-check every point below against current Apple documentation and test on real devices before relying on it.

## Install

- There is no install prompt. Users must tap **Share, then Add to Home Screen** in Safari. Show a short, dismissible hint on iOS Safari when the app is not yet installed, with the steps.
- Detect it: iOS device, not already in standalone mode (`navigator.standalone` or `matchMedia('(display-mode: standalone)')`).
- Provide an `apple-touch-icon` (180 px) and `apple-mobile-web-app-title`; set `viewport-fit=cover`.
- Installed apps open without Safari's browser bars.

## Push notifications

- Web push works only for a PWA that was added to the Home Screen, and only on iOS and iPadOS versions that support it (16.4 or newer). In a normal Safari tab it does not.
- Ask for permission only after a user tap inside the installed app.
- Before the app is installed, show the install hint instead of an Enable notifications button.
- Keep payloads small; use a `tag` per chat; include `chatId` so a tap opens the chat. Details in `PUSH.md`.
- Delivery timing is controlled by iOS; do not promise instant delivery.

## Offline and storage

- Full offline mode: app shell cache, IndexedDB, outbox. See `OFFLINE.md`.
- Safari can clear website data (including IndexedDB and caches) for sites not used for a period when they run in the browser. A Home Screen app is not subject to the same clean-up, so encourage installing. Do not treat on-device data as the only copy: the server always holds messages.
- There is no Background Sync API. Flush the outbox when the app opens, when it returns to the foreground (`visibilitychange`), and when the socket reconnects.
- Call `navigator.storage.persist()` where supported; do not depend on it.

## Voice notes and media

- Safari records `audio/mp4` with `MediaRecorder` (not webm). Choose the first supported type from the list in `FRONTEND.md`.
- Audio and video playback usually needs a user tap first; never rely on autoplay.
- File input and photo library work via `<input type="file" accept="image/*">`. Resize before upload.
- Microphone and camera need HTTPS and a user gesture.

## Calls

- `getUserMedia` and WebRTC work in Safari and in the installed app. Use TURN (see `CALLS.md`).
- A backgrounded web app may be suspended, which can drop the call. Tell users to keep the app open during a call; push can announce incoming calls.

## UI

- Single-pane layout on iPhone; iPad portrait and landscape use the same rules (offline on), and iPad in landscape may use the two-pane layout.
- Use `100dvh` and `env(safe-area-inset-*)` for the notch and home indicator.
- Inputs at 16 px or larger so Safari does not zoom on focus.
- Avoid `position: fixed` keyboard glitches: keep the composer in normal flow of a flex column and test with the keyboard open.
- Touch targets at least 44 px. Respect Reduce Motion.
- `backdrop-filter` is supported; keep blur counts low for older devices.

## Optional later: App Store

A native wrapper (for example Capacitor) would be needed for the App Store and for full background behaviour. Out of scope for the MVP.

## Tests (real devices)

- iPhone and iPad with the current iOS version and one older supported version.
- Add to Home Screen; open the app; check the install hint disappears.
- Enable notifications in the installed app; send a message from another device with the app closed; tap the notification.
- Airplane mode: open, read, write messages, reconnect, confirm order and no duplicates; confirm the outbox flushes when returning to the foreground.
- Voice note recorded on iPhone plays on a laptop and on Android.
- Video call to an Android phone on a different network.
- Leave the installed app unused for days, reopen: it still loads and re-syncs from the server.
