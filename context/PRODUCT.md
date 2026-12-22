# Product

## What KONGOSA is

A fast, simple chat app that works on any phone or computer from the browser, can be installed like an app, and stays usable on weak mobile connections.

## Principles

1. One codebase for every device.
2. Never leave the user guessing: always show connection state and whether a message was sent, delivered or read.
3. Phones are personal and lose signal, so they get offline use. PCs are often shared, so they keep no message history on the device.
4. Light on data: small downloads, resized images, low-bitrate voice, optional Low data mode.

## MVP scope

| Area | Included |
| --- | --- |
| Accounts | Sign up, log in, log out, find people by username, edit display name |
| Chats | One-to-one chats and group chats; create a group and add members at creation; leave a group |
| Messages | Text, images, files, voice notes; sent, delivered and read ticks; typing indicator; online status |
| Notifications | Web push when the app is closed |
| Calls | One-to-one voice and video calls |
| Offline (mobile only) | App opens offline; saved chats readable; messages written offline send in order on reconnect; waiting messages arrive on reconnect |
| Install | Installable on Android, iPhone, iPad and desktop browsers |

## Out of scope for the MVP

End-to-end encryption, group calls, message editing and deletion, status or stories, removing group members and admin tools, profile photos (initials are shown), message search, native store apps, SMS fallback, Bluetooth or Wi-Fi Direct messaging, light theme.

## Targets to validate (suggested, not promises)

| Measure | Target |
| --- | --- |
| Message delivery between two online users | Under 1 second at the 95th percentile |
| First load on a mid-range phone over 3G | Usable in under 5 seconds |
| JavaScript for the first screen | Under 200 KB compressed |
| Concurrent WebSocket connections per server process | At least 1,000 |
| Voice note size | About 24 kbps audio |

## Platform behaviour at a glance

| Capability | Mobile (phone, tablet) | PC |
| --- | --- | --- |
| Install as app | Yes | Yes, in its own window |
| Open without connection | Yes | No: offline screen with Retry |
| Saved chats kept on device | Yes (IndexedDB) | No: memory only while the page is open |
| Write messages offline | Yes, queued | No: composer disabled |
| Receive waiting messages | On reconnect | As soon as the page is online |
| Push notifications | Yes (iPhone: after Add to Home Screen) | Yes, while the browser runs |

## Glossary

- **PWA**: a web app with a manifest and service worker that can be installed.
- **Outbox**: the on-device queue of messages not yet sent (mobile only).
- **clientId**: a UUID the device makes for each message so a resend never creates a duplicate.
- **Store-and-forward**: the server keeps messages for offline users and delivers them when they reconnect.
- **TURN**: a relay server that carries call media when a direct path is blocked.
