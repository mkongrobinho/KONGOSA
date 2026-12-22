# Desktop (PC: Windows, macOS, Linux)

On a PC, KONGOSA is the same web app in a wider layout. It can be installed so it opens in its own window, like YouTube's web app, but it needs an internet connection and keeps no message history on the device.

## Behaviour

| Topic | Rule |
| --- | --- |
| Layout | Two panes: chat list on the left, conversation on the right. Wider than about 760 px |
| Install | Yes, as a window app. No offline use |
| Offline | Offline screen with a Retry button. Composer disabled while the WebSocket is down |
| Storage | No IndexedDB for messages. Messages live in memory while the page is open; the token is kept for sign-in |
| Receiving | Waiting messages arrive as soon as the page is online again |
| Push | Works while the browser is running (even with the window closed in Chromium browsers) |
| Calls | Voice and video with the computer's microphone and camera |

The reason for the split: PCs are often shared or public, so leaving no history behind is safer.

## Detection

PC means `OFFLINE_ENABLED === false` (see `FRONTEND.md`). A narrow desktop window still counts as a PC; only the layout changes with width, not the offline rule.

## Installing

| Browser | How |
| --- | --- |
| Chrome, Edge | Install icon in the address bar, or menu then Install KONGOSA; show your own Install button using `beforeinstallprompt` |
| Safari on macOS | File menu then Add to Dock |
| Firefox on desktop | Does not offer install; the app works as a normal web page |

Manifest: `display: "standalone"`, `start_url: "/"`, name and short name, theme and background colours, icons at 192 and 512 px (PNG) plus a maskable icon. A service worker is required for installability: use the network-only worker with `offline.html`.

## Keyboard

| Keys | Action |
| --- | --- |
| Enter | Send |
| Shift+Enter | New line |
| Ctrl or Cmd + K | Focus search |
| Esc | Close modal, or leave the open chat on narrow windows |
| Up / Down in the chat list | Move selection; Enter opens |

On touch screens Enter inserts a new line and the send button sends.

## Layout details

- Two-pane glass layout with 20 px gaps, panels 28 to 32 px radius.
- Message column max width about 62 percent of the pane for readability.
- Window resize: below about 760 px switch to the single-pane phone layout.
- Right-click or hover actions are post-MVP.

## Notifications

Ask permission only after the user taps "Enable notifications". Notification click focuses the window and opens the chat. Use one notification per chat (`tag`) so many messages replace one.

## Offline screen

Small static page (cached) with the KONGOSA wordmark, "You are offline", a Retry button, and a line saying messages cannot be sent until you reconnect.

## Tests

- Chrome and Edge on Windows, Chrome and Safari on macOS, Chrome on Linux.
- Install, open in its own window, go offline: offline screen appears; nothing written to IndexedDB (check DevTools).
- Resize across 760 px: layout switches without losing the open chat.
- Notification permission, click opens the right chat.
- Voice note and call with a real microphone and camera.
