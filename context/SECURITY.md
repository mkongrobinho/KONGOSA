# Security

A chat app holds private conversations. Treat security as part of every phase, and run the checklist in every review.

## Accounts and sessions

- [ ] Passwords hashed with bcrypt (cost 10 or higher); minimum 8 characters.
- [ ] `JWT_SECRET` from the environment; the server refuses to start in production without it; tokens expire.
- [ ] Same error for unknown user and wrong password.
- [ ] Rate limits on login, registration, upload, user search and WebSocket messages (values in `BACKEND.md`).
- [ ] On logout: forget the token, delete the push subscription, clear IndexedDB and caches (mobile).

## Authorisation

- [ ] Every message, `delivered`, `read`, `typing`, history and call-signal request checks that the user is a member of the chat (or shares a chat with the callee).
- [ ] The server never trusts ids or flags sent by the client for another user.
- [ ] Group leave and direct-chat creation validate that the target users exist.

## Input and output

- [ ] All inputs validated with zod; reject unknown shapes.
- [ ] Parameterised SQL only.
- [ ] Message text rendered as plain text; no `innerHTML` or `dangerouslySetInnerHTML`.
- [ ] Message length limit (4000) and WebSocket `maxPayload` (256 KB).
- [ ] File messages accept only URLs starting with `/uploads/`.

## Uploads

- [ ] Size limit; random 128-bit filenames; sanitised extension.
- [ ] Images and audio served inline; everything else forced to download (`Content-Disposition: attachment`).
- [ ] `X-Content-Type-Options: nosniff` on `/uploads`.
- [ ] Known MVP limitation: upload links are unguessable but not login-protected. For sensitive use, serve files through an authenticated route or signed, expiring URLs.

## Transport and browser

- [ ] HTTPS everywhere (browsers need it for microphone, camera and push). HSTS enabled.
- [ ] WebSocket over `wss`. Do not log query strings (the token is in the URL).
- [ ] CORS limited to your origin in production.
- [ ] Security headers: Content-Security-Policy (scripts from your origin only), `X-Content-Type-Options`, `Referrer-Policy`, frame protection.
- [ ] Service worker never caches `/api`, `/uploads` or the WebSocket.

## Calls

- [ ] Short-lived TURN credentials; TURN secret only on the server and coturn.
- [ ] coturn denies relay to private network ranges.
- [ ] Signals are relayed only between users who share a chat; never stored or logged.

## Secrets and operations

- [ ] No secrets in the repository; `.env` ignored by git; production secrets in the host's secret store.
- [ ] VAPID private key, JWT secret, database password and TURN secret are unique per environment.
- [ ] Logs never contain passwords, tokens, message bodies or push payloads.
- [ ] Dependencies audited (`npm audit`) before launch and monthly after.
- [ ] Daily database backups stored off the server; restore tested.

## Privacy

- Messages are stored readable by the server in the MVP. Say so in a short privacy policy. End-to-end encryption is a later project.
- Let users delete their account and data.
- Collect only what is needed: username, display name, password hash, push subscription.
- On shared PCs nothing is stored on the device; on phones, saved chats live in IndexedDB and are cleared on logout.

## Offline rule is not a security boundary

The mobile-only offline rule is enforced in the client to avoid leaving history on shared computers. A determined user can change it. Treat it as a product rule only.
