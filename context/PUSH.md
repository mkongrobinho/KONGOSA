# Web push

Push lets the server wake the service worker and show a notification even when the app is closed. It uses the Web Push protocol with VAPID keys and the `web-push` package.

## Setup

1. Generate keys once: `npx web-push generate-vapid-keys`. Put them in `VAPID_PUBLIC_KEY` and `VAPID_PRIVATE_KEY`; set `VAPID_SUBJECT` to a `mailto:` address. Never commit the private key.
2. Register the service worker when the app loads.
3. In the profile screen, an **Enable notifications** button asks for permission (browsers require a user action), then calls `registration.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey })` with the public key from `GET /api/push/key`.
4. Send the subscription to `POST /api/push/subscribe`. The server stores one row per device in `push_subscriptions`.
5. On logout call `DELETE /api/push/subscribe` and unsubscribe locally.

## When the server sends

- A message arrives for a user who has **no open WebSocket**: send a push to each of their subscriptions.
- A call invite reaches a user: send a push with high urgency.
- Never send a push to the sender, and do not send one for a chat the user has open (they have a socket).

## Payload (keep it small; no secrets)

```json
{ "title": "username", "body": "short preview", "chatId": "uuid", "tag": "chat-<chatId>" }
```

For images, voice notes and files use "Photo", "Voice note", or the file name instead of content. Call invite: `{ "title": "Incoming video call", "body": "username is calling you", "tag": "call-<callId>" }`.

## Service worker

```js
self.addEventListener('push', (e) => {
  const d = e.data ? e.data.json() : {};
  e.waitUntil(self.registration.showNotification(d.title || 'KONGOSA', {
    body: d.body, tag: d.tag, renotify: Boolean(d.tag),
    icon: '/icon-192.png', badge: '/icon-192.png', data: { chatId: d.chatId },
  }));
});

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const chatId = e.notification.data && e.notification.data.chatId;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((list) => {
    for (const c of list) if ('focus' in c) { c.postMessage({ type: 'open-chat', chatId }); return c.focus(); }
    return self.clients.openWindow(chatId ? `/?chat=${encodeURIComponent(chatId)}` : '/');
  }));
});
```

## Server rules

- Delete a subscription when the push service answers 404 or 410.
- Use a `tag` per chat so ten messages replace one notification.
- Set a time-to-live (for example one day) so stale notifications are dropped.
- Failures never block message delivery; log and continue.

## Platform notes

| Platform | Notes |
| --- | --- |
| Android Chrome | Works in the browser and when installed. Battery savers can delay delivery |
| iPhone and iPad | Only for the app added to the Home Screen, on versions that support web push (16.4 or newer); permission requested from inside the installed app |
| Desktop Chrome, Edge, Firefox | Works while the browser is running. Safari on macOS has its own support; test it |

## Tests

- Subscribe, close the app, send a message from another device: notification appears, tap opens the chat.
- Expired subscription is removed after a 410.
- No push is sent while the user's socket is open.
- Revoking the permission stops notifications and the UI reflects it.
