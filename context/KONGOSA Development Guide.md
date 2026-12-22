# KONGOSA Development Guide

Oct 15, 2026 · @Mkong Robinho

## 1. Overview

KONGOSA is a real-time chat platform delivered as one installable web app (PWA) that runs on phones and computers, built on Node.js, WebSockets and PostgreSQL.

**Goals**

- One codebase for every device, installable from the browser with no app store.
- Messages arrive instantly and are stored, so nothing is lost when a user is offline.
- Works on slow or unstable mobile networks, with automatic reconnection.

**MVP scope (your decisions)**

- Accounts: sign up, log in, find people by username.
- 1-to-1 chats and group chats.
- Images, files and voice notes.
- Push notifications when the app is closed.
- 1-to-1 voice and video calls.

* Offline use on phones and tablets: the installed app opens without a connection, saved chats stay readable, and messages written offline send when the connection returns. On PCs the app needs a connection.

**Suggested to defer until after launch**

- End-to-end encryption, group calls, message editing and deletion, status updates, native store apps.

## 2. Stack and architecture

The browser talks to one Node.js server over two channels: REST for accounts, history and uploads, and a WebSocket for everything live (messages, typing, read receipts, call signalling).

&#91;embedded content: architecture · browser, server, services\]

The browser reaches the server over REST and one WebSocket; only the server touches the database, file storage and the push service.

| Layer | Choice | Why |
| --- | --- | --- |
| Client | React + Vite (or the framework you already know) | One responsive UI for phone and computer; builds to static files |
| Server | Node.js + Express | REST API and static hosting in one process |
| Real-time | `ws` library | Plain WebSockets, no extra protocol to learn |
| Database | PostgreSQL | Reliable storage for users, chats and message history |
| Auth | bcrypt + JWT | Stateless login that works for REST and WebSocket |
| Media | Local disk in development, S3-compatible bucket in production | Keeps large files out of the database |
| Push | Web Push (VAPID) with the `web-push` package | Notifications when the app is closed |
| Calls | WebRTC with STUN and a TURN server (coturn) | Peer-to-peer audio and video |
| Hosting | One VPS with Docker Compose and HTTPS | Cheapest way to start; scale later |

**Suggested project layout**

```text
kongosa/
  client/          React app, service worker, manifest
  server/
    src/
      routes/      auth, chats, messages, uploads, push
      ws/          connection, events, call signalling
      db/          schema.sql, queries
      config.js
  docker-compose.yml   Postgres, server, coturn
```

## 3. Phased roadmap

Build in seven phases, each ending with something you can demo on a real phone; expect roughly 9 to 13 weeks for a team of two or three (an estimate, adjust to your team). Each phase has a ready-to-paste prompt for your AI agent in Appendix A; the agent drafts the code and you spend your time on review and real-device testing.

1. **Foundations (about 1 week).** Repository, Docker Compose with PostgreSQL, schema, sign up and log in, deployed over HTTPS.
   - Done when: you can create an account and log in from a phone and a laptop on the deployed URL.
2. **Core messaging (1 to 2 weeks).** WebSocket connection, 1-to-1 chats, message history, chat list with unread counts, automatic reconnection, built with the glass design tokens from section 13.
   - Done when: two devices chat in real time and a page refresh keeps the history.
3. **Groups and presence (about 1 week).** Create groups, add members, typing indicators, read receipts, online status.
   - Done when: three people can talk in one group and see who has read each message.
4. **Media (about 1 week).** Image and file upload, image preview, voice-note recording and playback.
   - Done when: a voice note recorded on a phone plays on a laptop.
5. **PWA, offline and push (1 to 2 weeks).** Manifest, service worker, install prompt, offline storage and outbox, push subscription and delivery.
   - Done when: a closed, installed app on Android shows a notification for a new message, and a message written in airplane mode sends itself when the connection returns.
6. **Calls (1 to 2 weeks).** WebRTC signalling, accept and reject, mute and camera toggle, TURN server.
   - Done when: a video call connects between two phones on different mobile networks.
7. **Hardening and launch (1 to 2 weeks).** Security review, rate limits, automated tests, monitoring, backups, closed beta with real users.
   - Done when: the launch checklist in section 14 is fully ticked.

## 4. Data model

Five tables cover the whole MVP: a chat is either direct or a group, and both use the same membership and message tables.

| Table | Key columns | Notes |
| --- | --- | --- |
| users | id, username (unique), display\_name, password\_hash | Never store plain passwords |
| chats | id, type (direct or group), name, direct\_key (unique), created\_by | direct\_key = the two user ids sorted and joined, so a pair can never get two chats |
| chat\_members | chat\_id, user\_id, role, last\_read\_id | Primary key (chat\_id, user\_id); last\_read\_id drives unread counts and read receipts |
| messages | id (auto-increment), chat\_id, sender\_id, kind, body, file\_url, file\_name, file\_mime, created\_at | kind is text, image, file or audio |
| push\_subscriptions | id, user\_id, endpoint (unique), data (JSON) | One row per browser or device |

**Indexes that matter**

- messages on (chat\_id, id descending): loads the latest page of a chat quickly.
- chat\_members on user\_id: builds the chat list for a user.
- push\_subscriptions on user\_id: finds a user's devices when sending a push.

**Design choices**

- Use the message id, not the timestamp, for ordering and pagination: it is unique and always increasing.
- Unread count = messages in the chat with an id above last\_read\_id, sent by someone else.
- Delete cascades from users and chats keep the database clean without manual cleanup.

* Add a `client_id` column to messages, unique together with sender\_id, so a message resent after a dropped connection is never stored twice (needed for offline sending, section 10).

## 5. Real-time messaging

The server saves every message to PostgreSQL first and only then pushes it to the online members, so a crash can never show a message that was not stored.

**Connection and login**

1. The user logs in over REST and receives a JWT.
2. The client opens `wss://your-domain/ws?token=<JWT>`; the server verifies the token during the upgrade and refuses invalid ones.
3. The server keeps a map of user id to open sockets, because one user can be on a phone and a laptop at once.

**Events**

| Direction | Event | Carries | Purpose |
| --- | --- | --- | --- |
| Client to server | message | chatId, kind, body or file, tempId | Send a message |
| Server to client | message | the saved message, plus tempId for the sender | Deliver it; the tempId lets the sender replace its pending bubble |
| Both | typing | chatId, userId | Show "is typing" |
| Client to server | read | chatId, messageId | Save last\_read\_id |
| Server to client | read | chatId, userId, messageId | Update ticks for the sender |
| Server to client | presence | userId, online | Online and offline status |
| Both | call:signal | to, callId, signal | WebRTC signalling (section 8) |

**Rules that prevent common bugs**

- Always check chat membership on the server before saving or broadcasting; never trust the client.
- Limit message length (for example 4,000 characters) and the WebSocket payload size.
- Send a ping every 30 seconds and close sockets that do not answer, so dead connections disappear.
- On reconnect, wait with growing delays (1, 2, 4, up to 15 seconds), then reload the chat list and the open chat's latest messages to fill any gap.
- Show an unsent message as pending and mark it failed if the server returns an error for its tempId.

## 6. Media, files and voice notes

Upload the file first over REST, then send a normal chat message that points to the uploaded file; this keeps the WebSocket light and lets uploads fail or retry on their own.

**Upload flow**

1. The client sends the file to `POST /api/upload` as multipart form data with the login token.
2. The server stores it under a random 128-bit filename and returns its URL, original name and type.
3. The client sends a `message` event with kind image, file or audio and that file information.
4. The server accepts only URLs that start with `/uploads/`, so a user cannot make the chat point at an outside address.

**Voice notes in the browser**

- Record with `getUserMedia` and `MediaRecorder`; pick the first supported type from webm/opus, mp4 and ogg, because Safari records mp4 and Chrome records webm.
- Show a timer with cancel and send buttons while recording, then upload the recording as a normal audio file.
- Play it back with a plain `<audio controls>` element.
- Recording needs HTTPS (localhost counts) and the user's microphone permission.

**Limits and storage**

- Set a maximum size (25 MB is a sensible start) and return a clear error when a file is too large.
- Serve images and audio inline, and force every other type to download, so an uploaded HTML file can never run on your domain.
- In production, move uploads from local disk to an S3-compatible bucket (for example Cloudflare R2 or Backblaze B2) and serve them through a CDN.
- Later: generate thumbnails for images and delete files when their message or chat is deleted.

## 7. Push notifications

Push works through the service worker: the browser's push service wakes it even when the app is closed, and it shows the notification.

**Setup**

1. Generate a VAPID key pair once with `npx web-push generate-vapid-keys`; keep the private key secret in the server environment.
2. Register the service worker when the app loads.
3. After the user taps an "Enable notifications" button (browsers require a user action), ask permission and call `pushManager.subscribe` with the public key.
4. Send the subscription to `POST /api/push/subscribe`; the server stores it in push\_subscriptions.
5. When a message arrives for a user with no open WebSocket, the server calls `web-push` for each of that user's subscriptions.
6. In the service worker, handle `push` to show the notification and `notificationclick` to open the right chat.

**Details to get right**

- Delete a subscription when the push service answers 404 or 410; it is expired.
- Use a `tag` per chat so ten messages replace one notification instead of stacking.
- Keep the text short and never put secrets in the payload.
- Also show a notification from the open page when the tab is hidden, because no push is sent while a socket is open.

**Platform notes**

- Android Chrome: works in the browser and when installed.
- iPhone and iPad: push works only after the user adds KONGOSA to the Home Screen, so show an install hint on iOS.
- Desktop Chrome, Edge and Firefox: work in the browser.

## 8. Voice and video calls

Calls are peer-to-peer WebRTC: audio and video flow directly between the two devices, and your server only relays the small signalling messages needed to set the call up.

&#91;embedded content: call setup · 5 signalling steps\]

Steps 1 to 5 travel as `call:signal` events through the WebSocket server; either side can hang up at any time with an `end` event.

**Call sequence**

1. The caller gets the microphone (and camera for video) and sends `call:signal` with an `invite` and a new callId.
2. The server forwards it to the callee's open sockets and also sends a push notification.
3. The callee sees an incoming-call screen. Decline sends `reject`; accept gets the callee's microphone and camera and sends `accept`.
4. On `accept`, the caller creates a peer connection, makes an offer and sends it.
5. The callee sets the offer, creates an answer and sends it back.
6. Both sides send ICE candidates as `ice` messages until a path is found; the call is then connected.
7. Either side sends `end` to hang up; both stop their tracks and close the connection.

**STUN and TURN**

- STUN lets each device discover its public address; free public STUN servers are fine to start.
- On many mobile networks and company Wi-Fi a direct path is impossible, so you need a TURN server that relays the media. Run `coturn` on your VPS with a username and password, and send its address to clients in the `ready` message.
- Without TURN, calls will work in testing on one Wi-Fi network and fail for many real users.

**Pitfalls**

- Queue ICE candidates that arrive before the remote description is set, then add them once it is.
- Only allow signalling between users who share a chat, so strangers cannot ring each other.
- Handle a busy callee (reject with reason busy), no answer (stop ringing after about 45 seconds) and an offline callee.
- `getUserMedia` needs HTTPS, and iOS needs a user tap before audio and video play.
- Group calls need an SFU server (such as LiveKit or mediasoup); keep them out of the MVP.

## 9. PWA: one app for phone and computer

A PWA becomes installable when it has a web manifest, a service worker and HTTPS; after that, users add it to their home screen or desktop like any app.

**Installability checklist**

- `manifest.webmanifest` with name, short\_name, start\_url, display set to standalone, theme and background colours.
- Icons at 192 and 512 pixels in PNG, and a maskable version (keep the artwork inside the centre 80 percent).
- A service worker: on mobile it caches the app shell (HTML, CSS, JavaScript) and falls back to it when offline; on a PC it goes to the network and shows a small offline page (section 10).
- Never cache `/api`, `/uploads` or the WebSocket; the app stores message data itself in IndexedDB (section 10) for offline reading.
- On Android, capture `beforeinstallprompt` and show your own Install button; on iOS, show a short "Share, then Add to Home Screen" hint.

**Responsive layout**

- Computer: two panes, chat list on the left and the open conversation on the right.
- Phone (under about 760 pixels wide): one pane at a time, with a back button; support the phone's back gesture by pushing a history entry when a chat opens.
- Use `100dvh` for full-height screens so mobile browser bars do not hide the composer, and `env(safe-area-inset-bottom)` for phones with a home indicator.
- Make tap targets at least 40 pixels, and let Enter send on computers but insert a new line on touch screens.
- Support dark mode with `prefers-color-scheme`.

**Updates**

- Serve the app shell network-first so users get new versions at once, with the cache only as the offline fallback.
- Change the cache name whenever you change the list of cached files.

## 10. Offline access

On mobile, KONGOSA works offline in two layers: the installed app opens without a connection and shows your saved chats, and anything you write offline is queued and sent by itself when the connection returns. On a PC it behaves like YouTube's web app: installable in its own window, but it needs an internet connection.

| Feature | Offline on mobile | What happens |
| --- | --- | --- |
| Open the app | Yes | The service worker serves the app from its cache |
| Read saved chats and messages | Yes | Shown from the device's IndexedDB storage |
| Send text, images, files, voice notes | YES | Shown as pending, sent in order on reconnect |
| Receive new messages | YES | They arrive through a history sync as soon as the connection returns |
| Typing, online status | No | Need the live connection |
| Voice and video calls | No | Need the network by nature |

**Platform rules: offline is mobile only**

At start-up KONGOSA decides whether the device is mobile (phone or tablet) or a PC, and switches the offline features on for mobile only. On a PC the app is a normal web app, like YouTube on the web: installable in its own window, but it needs an internet connection.

| Capability | Mobile | PC |
| --- | --- | --- |
| Install as an app | Yes | Yes, in its own window |
| Open without a connection | Yes | No: an offline screen with a Retry button |
| Saved chats kept on the device | Yes, in IndexedDB | No: messages live in memory while the page is open |
| Write messages while offline | Yes, queued in the outbox | No: the composer is disabled and asks the user to reconnect |
| Receive waiting messages | Yes, history sync on reconnect | Yes, as soon as the page is online again |
| Push notifications | Yes (iPhone: after Add to Home Screen) | Yes, while the browser is running |

Why split it this way: PCs are often shared or public, so leaving no message history on them is safer, while phones are personal and are the devices that lose signal.

```js
const ua = navigator.userAgent;
const isIpadOs = /Macintosh/.test(ua) && navigator.maxTouchPoints > 1;
export const OFFLINE_ENABLED =
  Boolean(navigator.userAgentData?.mobile) ||
  /Android|iPhone|iPad|iPod/i.test(ua) ||
  isIpadOs;
```

- When `OFFLINE_ENABLED` is false: do not open IndexedDB, do not create the outbox, give the service worker a network-only strategy with a small offline page (it is still needed for installability), and disable the composer while the WebSocket is down.
- When it is true: build everything described in this section, and clear IndexedDB and the caches on logout.
- This is a product rule enforced in the client, not a security boundary: a determined user can change it. That is acceptable here because its purpose is to avoid leaving history on shared computers.

**Receiving messages while offline**

No web app can receive a new message with zero connectivity, because messages travel through the server. KONGOSA gets as close as possible with store-and-forward delivery:

- The server saves every message, so a message sent to someone who is offline waits and is delivered the moment their device gets any connection, even a few seconds of signal.
- On reconnect the app asks for everything after the last message id it holds, so nothing is missed and nothing is shown twice.
- Add a `delivered` event: the recipient's device confirms receipt, and the sender's tick changes from sent to delivered to read.
- Push notifications tell a person with the app closed that something is waiting, as soon as the phone is online (section 7).

**Later options, outside the MVP**

- SMS fallback: send an SMS to a recipient who has been offline for a while, through a gateway such as Africa's Talking or Twilio. It needs phone numbers and costs per message.
- Device-to-device messaging over Bluetooth or Wi-Fi Direct: needs a native Android app (for example with Google's Nearby Connections) and does not work in a web browser or on an iPhone PWA.

**Built for weak networks, like Facebook Lite and Messenger**

Those apps stay usable offline the way this section describes: you open them, read saved conversations, and write messages that wait with a clock icon until the connection returns. KONGOSA follows the same model and adds lite-app habits for slow, expensive mobile data:

- Show a clock on pending messages, one tick when sent, two when delivered; never block the composer while offline.
- Keep the first load small: a sensible target is under 200 KB of compressed JavaScript, with the voice recorder and call code loaded only when first used.
- Resize images on the phone before upload (for example 1280 pixels wide at about 70 percent JPEG quality) and record voice notes at a low bitrate (for example 24 kbps).
- In low-data mode, show a small blurred preview and download images and files only when tapped.
- Retry uploads automatically, in chunks for large files, so a dropped connection resumes instead of restarting.
- Switch a video call to audio only when the connection is weak.
- Offer a Low data mode switch that turns all of this on, and test the app on a throttled 2G or 3G connection in browser DevTools.

**How to build it**

1. Cache the app shell with the service worker (section 9); a library such as Workbox saves time.
2. Store data in IndexedDB, not localStorage, using a helper such as `idb` or Dexie. Keep three stores: chats, the latest 200 or so messages per chat, and an outbox of unsent messages.
3. Render from IndexedDB first, then refresh from the server and update the store, so the screen is never empty.
4. Give every outgoing message a client-made id (a UUID), save it to the outbox, then send it. When the server echoes it back with the same id, remove it from the outbox.
5. Make sending safe to repeat: add a `client_id` column to messages, unique together with the sender, so a message resent after a dropped connection is stored only once.
6. Keep files and voice notes recorded offline in the outbox as blobs, and upload them when the connection returns.
7. On reconnect, flush the outbox in order, then fetch each chat's new messages with a request such as `GET /api/chats/:id/messages?after=<last id>` (add `after` to the history endpoint).
8. Treat the WebSocket state as the truth for "online"; `navigator.onLine` can say online with no real internet. Show an "Offline, messages will send later" banner.
9. Optional: the Background Sync API can send the outbox even after the tab closes, but only on Chrome and Edge (including Android), so keep the on-open flush as the main path.

**Storage and privacy**

- Call `navigator.storage.persist()` so the browser is less likely to delete the data when space runs low.
- Messages stored on the device are readable by anyone using it: clear IndexedDB and the caches on logout, and warn users on shared computers.
- Cap the cache: keep recent messages per chat and drop old image and audio blobs first.

**Installing like YouTube web on a PC**

- Chrome and Edge show an install icon in the address bar; the app then opens in its own window and needs a connection.
- Safari on Mac offers Add to Dock; Android offers an install prompt; iPhone and iPad use Share, then Add to Home Screen.
- iOS can erase a website's saved data after a period of non-use in the browser; an installed app is not affected, so encourage installing.

**How to test**

- In browser DevTools, tick Offline under Network, reload, and confirm the app opens and chats are readable.
- Send three messages offline, go back online, and confirm they arrive once, in order.
- Repeat on a real phone in airplane mode.

## 11. Security and privacy

A chat app holds private conversations, so treat security as a feature of every phase rather than a final step.

**Accounts and sessions**

- Hash passwords with bcrypt (cost 10 or higher) and require at least 8 characters.
- Store the JWT secret in an environment variable, refuse to start in production without it, and set token expiry.
- Return the same error for a wrong username and a wrong password.
- Rate-limit login, registration and message sending (for example with `express-rate-limit` and a per-socket message counter).

**Data and uploads**

- Use HTTPS everywhere; browsers will not give microphone, camera or push access without it.
- Use parameterised SQL queries only; never build queries from user text.
- Render all message text as plain text in the page, never as HTML, to prevent cross-site scripting.
- Validate upload size, give files random names, and force downloads for non-media types.
- Check on the server that the sender belongs to the chat for every message, read event and history request.

**Privacy**

- Messages are stored readable by the server in the MVP; say so in a short privacy policy. End-to-end encryption is a later project.
- Let users delete their account and data; back up the database daily and test restoring it.
- Collect only what you need: username, display name and password hash.

**Known MVP limitation**

- Upload links are unguessable but not login-protected; for sensitive use, serve files through an authenticated route or signed, expiring URLs.

## 12. Testing, deployment and operations

Start on a single server, test the parts that break most often, and add scale only when your numbers ask for it.

**Testing**

| Level | What to cover | Tools |
| --- | --- | --- |
| Unit | Password hashing, token checks, message validation | Vitest or Jest |
| API | Register, login, create chat, history, upload, membership checks | Supertest against a test database |
| WebSocket | Two clients send and receive, non-members are refused | `ws` client in a test script |
| Manual on real devices | Voice note on iPhone and Android, install, push, calls across two networks | Your own phones |

**Environments**

- Development: Docker Compose with PostgreSQL on your machine; use `localhost`, which browsers treat as secure.
- Testing on phones: expose your machine with a tunnel (for example Cloudflare Tunnel or ngrok) to get HTTPS.
- Production: a VPS with Docker Compose running the server, PostgreSQL and coturn, behind Caddy or Nginx for HTTPS certificates.

**Operations**

- Keep secrets (JWT secret, database URL, VAPID keys, TURN password) in environment variables, never in the repository.
- Run database migrations on start, and take a daily PostgreSQL backup stored off the server.
- Log errors and watch uptime with a free monitor; add basic metrics (connected sockets, messages per minute).
- **Scaling later:** one Node process handles thousands of sockets. To run several, add Redis publish and subscribe so a message reaches users connected to other processes, and move uploads to object storage.

## 13. UI and UX design: the glass palette

KONGOSA uses a glass look: frosted, translucent panels floating over softly glowing colour, with one mint accent that always means "yours" or "go". The phone, desktop, call and palette screens are on the canvas [KONGOSA Glass UI](https://claude.ai/artifact/KezcEx8zE2GZMYQRakCJxm); it is private to you until you share it from its Share menu.

**Design tokens (copy into your CSS)**

```css
:root {
  --bg: #070D1A;
  --orb-teal: #14B8A6;
  --orb-sapphire: #2563EB;
  --orb-violet: #7C3AED;
  --orb-amber: #F59E0B;
  --glass-quiet: rgba(255,255,255,0.08);
  --glass: rgba(255,255,255,0.12);
  --glass-selected: rgba(255,255,255,0.20);
  --glass-edge: rgba(255,255,255,0.20);
  --glass-highlight: rgba(255,255,255,0.35);
  --mint: #5EEAD4;
  --amber: #FBBF24;
  --rose: #F43F5E;
  --text: #F5F8FF;
  --text-2: rgba(245,248,255,0.74);
  --text-3: rgba(245,248,255,0.64);
}
.glass {
  background: var(--glass);
  border: 1px solid var(--glass-edge);
  backdrop-filter: blur(26px) saturate(150%);
  -webkit-backdrop-filter: blur(26px) saturate(150%);
  box-shadow: 0 10px 40px rgba(0,0,0,0.35), inset 0 1px 0 var(--glass-highlight);
}
```

**How the glass look works**

- Glass needs colour behind it: place three or four blurred orbs (blur 70 to 100 px) on the deep navy base, behind the panels, and keep them still.
- Corners: 28 to 32 px on panels, 20 px on message bubbles (with one 6 px corner toward the sender), fully round on buttons.
- Sent messages are mint-tinted glass (mint at 26% fill, 50% border); received messages are neutral glass.
- Amber means attention or waiting (unread badge, offline banner, clock on an unsent message); rose is only for ending a call and for errors.
- Fonts: Sora for the wordmark and titles, Manrope for everything else. Self-host both so they load offline, and fall back to system-ui.

**What each screen shows**

- Chats: offline banner, search, filter chips, rows with online dot, unread badge and a clock on messages waiting to send, plus a bottom tab bar (Chats, Calls, People, Profile).
- Conversation: back, voice and video call buttons; bubbles with sent, read and waiting ticks; voice note with waveform; an amber offline note above the composer; attach, text field and a mint microphone button.
- Video call: a large avatar when the camera is off, a weak-connection chip with Switch to audio, and mute, camera, flip and end buttons.
- Desktop: two panes, chat list on the left with an Install KONGOSA card, conversation on the right, using the same components as the phone.

**UX principles**

- Thumb first on phones: main actions sit in the lower part of the screen and every touch target is at least 44 px.
- Always show state: connection, sending status and unread counts, so nobody has to guess whether a message went out.
- Fewest taps for the common action: open a chat and type, tap the microphone to record, one tap to call.
- Feel fast: skeleton rows while loading, messages appear instantly as pending, and back navigation shows cached data at once.
- Calm motion: 150 to 250 ms transitions, honour `prefers-reduced-motion`, never animate the blur.
- Empty states say what to do next, for example "Tap the pencil to start a chat".

**Accessibility and performance for glass**

- Keep text at 4.5:1 contrast or better; where small text sits over a bright orb, raise the glass fill to 18 to 22%.
- Add a Reduce transparency setting that swaps glass for solid panels (for example #101A2E), and use the same solid style inside `@supports not (backdrop-filter: blur(1px))`.
- Blur is costly on cheap phones: blur only bars and panels, never every message, allow at most three blurred layers on screen, and turn blur off in Low data mode.
- Never rely on colour alone: ticks, clock icons and text labels carry the meaning, and icon-only buttons need an `aria-label`.
- A light theme (frosted white over pale orbs, same token names) is a good post-launch addition.

## 14. Team workflow and launch checklist

Split the work by layer so people rarely edit the same files, and agree on the WebSocket events in section 5 before anyone builds on them.

**Suggested split for a team of three**

| Person | Owns | Starts with |
| --- | --- | --- |
| Backend | REST API, database, WebSocket server, uploads, push | Phase 1 and 2 |
| Frontend | Chat UI, composer, voice-note recorder, PWA, responsive layout | Phase 2 screens against a mock API |
| Real-time and operations | Calls, TURN server, deployment, monitoring | Phase 1 deployment, then Phase 6 |

**Working rules**

- Use short-lived branches and pull requests; every merge is reviewed by another person.
- A feature is done when it works on a real phone, has error and offline states, and is covered by at least one test.
- Demo the result of each phase to a few real users before starting the next.

**Pre-launch checklist**

- [ ] Production runs on HTTPS with a strong JWT secret and no default passwords
- [ ] Registration, login, 1-to-1 and group chats work on Android, iPhone and desktop
- [ ] Images, files and voice notes send and play across devices
- [ ] Push arrives on an installed Android app, and the iOS install hint is shown
- [ ] A video call connects between two phones on different mobile networks through TURN
- [ ] Rate limits, upload limits and membership checks are tested
- [ ] Daily database backup runs and a restore has been tested
- [ ] Privacy policy and terms are published
- [ ] Error logging and uptime monitoring are active
- [ ] A closed beta of at least 20 real users has run for one week with the main bugs fixed

* [ ] On a phone, the app opens offline, saved chats are readable, and messages written offline send once, in order, on reconnect; on a PC, nothing is stored on the device and the composer is disabled while offline

## Appendix A. Build with your AI agent

The fastest route is to hand your AI agent this guide as its spec, one phase at a time, with a short context file and a clear Done when check for each phase. This appendix gives you the setup, the context file and one ready-to-paste prompt per phase.

**Setup (once)**

1. Create the repository with `client/` and `server/` as in section 2, plus a `docker-compose.yml` that starts PostgreSQL.
2. Export this guide as Markdown and save it in the repository as `docs/GUIDE.md`, so the agent can read the sections each prompt names.
3. Save the context file below as `AGENTS.md` in the repository root (or `CLAUDE.md` if you use Claude Code).
4. Create `client/src/styles/tokens.css` from the tokens in section 13 before any screen is built.
5. Export the screens from the KONGOSA Glass UI canvas as images into `docs/design/`, to attach to prompts that build screens.
6. Let the agent run the tests and the dev server, and give it a separate test database.

**Context file (AGENTS.md or CLAUDE.md)**

```text
# KONGOSA agent brief
KONGOSA is an installable chat web app (PWA) for phones and computers.
The spec is docs/GUIDE.md. Read the sections named in each task before coding.

Stack: React + Vite client, Node.js + Express + ws server, PostgreSQL.
Layout: client/ and server/ (GUIDE section 2).

Rules
- Work on one phase at a time. Do not start later phases.
- Plan first, then code, then run the tests, then summarise what changed and how to try it.
- Every feature gets a test, and npm test must pass before you stop.
- Check chat membership on the server for every message, read and history request.
- Render message text as plain text, never as HTML.
- Use parameterised SQL only. Read secrets only from environment variables.
- Use the CSS tokens in client/src/styles/tokens.css. Do not hard-code colours.
- Every screen works at 390 px and 1280 px wide and shows offline and pending states.
- Add no dependency without saying why.
- If something is unclear, ask one question; otherwise decide and note the assumption.

Commands (adjust to the repository)
- Database: docker compose up -d db
- Dev server: npm run dev in client/ and in server/
- Tests: npm test
```

**The loop for every phase**

1. Start a fresh agent session with only the context file and that phase's prompt (below).
2. Ask for a short plan and the list of files it will touch; approve or correct it.
3. Let it build and run the tests, then read its summary.
4. Try the result yourself on a real phone (through a tunnel) and on a laptop.
5. Run the review prompt, fix what it finds, and commit.

**Phase 1: Foundations**

```text
Phase 1: Foundations. Read GUIDE sections 2, 4 and 11.
Build the repo layout, docker-compose with PostgreSQL, the schema from section 4 as a migration, register and login endpoints (bcrypt and JWT), and a React sign-up and login screen using the glass tokens.
Done when: I can sign up and log in from a phone and a laptop, and tests cover register, login and a wrong password.
```

**Phase 2: Core messaging**

```text
Phase 2: Core messaging. Read GUIDE sections 4, 5 and 13.
Build the WebSocket server with token auth, 1-to-1 chats, message history paged by id, the chat list with unread counts, the chat screens from the Glass UI (one pane on phones, two panes on desktop), automatic reconnection with backoff, and a pending state with a client_id on every message.
Done when: two devices chat in real time and a refresh keeps the history; tests cover membership checks and a repeated client_id.
```

**Phase 3: Groups and presence**

```text
Phase 3: Groups and presence. Read GUIDE sections 4 and 5.
Build group creation and members, the typing indicator, delivered and read receipts, and online status.
Done when: three users talk in one group and see read ticks; tests cover rejecting non-members.
```

**Phase 4: Media**

```text
Phase 4: Media. Read GUIDE sections 6 and 10 (Built for weak networks).
Build the upload endpoint with a size limit and random filenames, image and file messages, image resizing on the phone before upload, the voice-note recorder (timer, cancel, send) and player, and safe serving of uploads.
Done when: a voice note recorded on a phone plays on a laptop; tests cover the upload limit and rejected file URLs.
```

**Phase 5: PWA, offline and push**

```text
Phase 5: PWA, offline and push. Read GUIDE sections 7, 9 and 10.
Build the manifest and icons and the OFFLINE_ENABLED check from section 10 (offline is for mobile devices only; on a PC use a network-only service worker with an offline page and disable the composer while disconnected). On mobile, build the service worker with an app-shell cache, an IndexedDB store (chats, messages, outbox), an outbox that flushes on reconnect, history sync with ?after=<last id>, the offline banner, the install prompt, and web push with VAPID where a notification click opens the chat.
Done when: a message written in airplane mode sends once, in order, when the connection returns, and an installed Android app shows a push for a new message.
```

**Phase 6: Calls**

```text
Phase 6: Calls. Read GUIDE section 8.
Build the call:signal relay (only between users who share a chat), the invite, accept, reject, offer, answer, ice and end flow, the incoming-call screen, mute, camera toggle, audio-only fallback, ICE servers from config with TURN support, and coturn in docker-compose.
Done when: a video call connects between two phones on different mobile networks.
```

**Phase 7: Hardening and launch**

```text
Phase 7: Hardening and launch. Read GUIDE sections 11, 12 and 14.
Add rate limits, check every endpoint against the security list, write the missing tests, add error logging and a health endpoint, a production Docker setup with HTTPS, and a daily database backup script.
Then walk the launch checklist in section 14 and report each item as done, failed or needs me.
```

**Review prompt (after every phase)**

```text
Review the work you just did as a strict security and quality reviewer. Check it against GUIDE section 11 and this phase's Done when line. List the problems by severity and fix the serious ones.
```

**Tips for speed**

- Agree the contract first: ask the agent to write `docs/API.md` listing every REST endpoint and WebSocket event from section 5 before any code, then build server and client in parallel in separate sessions or branches.
- Keep tasks small: one feature per prompt and a commit after each, so a bad result is cheap to undo.
- Ask for the failing test first, then the code that makes it pass.
- Point to guide sections instead of retyping requirements; when a decision changes, edit the guide first, then prompt.
- Use real devices early: voice notes, install, push and calls behave differently on phones than in a desktop browser.

**What you still do yourself**

- Review security-sensitive code (login, membership checks, uploads) and run the app: an agent can sound sure and still be wrong, so do not merge what you have not run.
- Create the keys and servers: VAPID keys, the TURN server and its password, the domain with HTTPS, and production secrets.
- Test calls across two mobile networks and push on an installed Android app.
