# Voice and video calls

One-to-one calls over WebRTC. Audio and video go directly between the two devices (or through a TURN relay); the Node.js server only relays small signalling messages over the existing WebSocket. Group calls are out of scope for the MVP (they need an SFU such as LiveKit or mediasoup).

## Call sequence

1. The caller gets the microphone (and camera for video), makes a `callId` (UUID) and sends `call:signal` with `{ type: "invite", video }`.
2. The server forwards it to the callee's open sockets and sends a push (high urgency). If the callee has no socket, the server sends the caller `{ type: "unavailable" }`.
3. The callee sees an incoming-call screen. Decline sends `reject` (reason `declined` or `busy`). Accept gets the callee's microphone and camera and sends `accept`.
4. On `accept` the caller creates the `RTCPeerConnection`, adds its tracks, creates an offer, sets it as the local description and sends `offer`.
5. The callee sets the offer, adds its tracks, creates an answer, sets it and sends `answer`.
6. Both sides send `ice` candidates as they appear. Candidates that arrive before the remote description is set are queued and added afterwards.
7. When connected, show the live call. Either side sends `end`; both stop their tracks and close the connection.

Signal shapes are in `API.md`.

## Signalling rules (server)

- Only relay between users who share a chat.
- Include `from` on the way down so the client knows who is calling.
- Do not store signals. Do not log SDP or candidates.
- Rate limit: invites per user per minute.

## ICE servers: STUN and TURN

- STUN lets each device discover its public address. A public STUN server is fine to start.
- On many mobile networks and company Wi-Fi a direct path is impossible, so a TURN server must relay the media. Without TURN, calls work in testing on one Wi-Fi and fail for many real users.
- Run `coturn` on your server (see `DEPLOYMENT.md`).
- Use **short-lived credentials**: the server signs a username and password with `TURN_SECRET` and returns them in `GET /api/me` and the `ready` event.

```ts
// server: TURN REST-style credentials
const expiry = Math.floor(Date.now() / 1000) + 3600;      // one hour
const username = `${expiry}:${userId}`;
const credential = crypto.createHmac('sha1', TURN_SECRET).update(username).digest('base64');
const iceServers = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: TURN_URLS.split(','), username, credential },
];
```

coturn must use `use-auth-secret` and the same `static-auth-secret`.

## Client states

`idle → ringing (incoming or outgoing) → connecting → live → ended`. Show: incoming screen (accept, decline), outgoing screen (calling, cancel), live screen (mute, camera, flip, end, weak-connection chip with "Switch to audio").

## Edge cases to handle

- Callee busy: reject with reason `busy`.
- No answer: stop ringing after about 45 seconds and send `end`.
- Callee offline: the server answers `unavailable`; show "Not available".
- Network change or drop: try an ICE restart once; if it fails, end the call.
- Permission denied for microphone or camera: show a clear message and end the call.
- Weak connection: offer to switch to audio only.
- Backgrounding on phones can suspend the page (especially iOS): tell users to keep the app open during a call.
- Calls need a network connection by nature; they are not available offline.

## Platform notes

`getUserMedia` needs HTTPS. iOS needs a user tap before audio or video plays. See `MOBILE-IOS.md` and `MOBILE-ANDROID.md`.

## Tests

- Two browsers on one machine: audio and video connect.
- Two phones on different mobile networks: connects only with TURN working.
- Reject, busy, no answer, callee offline, hang up from either side.
- Signalling between users with no shared chat is refused.
- Tracks and the peer connection are closed after the call (no lingering camera light).
