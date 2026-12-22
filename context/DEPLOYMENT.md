# Deployment and operations

Start on one server (a VPS) with Docker Compose: the Node.js app, PostgreSQL and coturn, behind Caddy for automatic HTTPS. Scale later only when your numbers ask for it.

## Environments

| Environment | Notes |
| --- | --- |
| Development | `docker compose up -d db`, run client and server with `npm run dev`. `localhost` counts as a secure context |
| Phone testing | Expose your machine through a tunnel (Cloudflare Tunnel or ngrok) to get HTTPS |
| Production | VPS with Docker Compose, a domain, HTTPS, daily backups |

## Environment variables

See the list in `BACKEND.md`. Keep them in `.env` for development (ignored by git) and in the host's secret store in production. Never print their values.

## docker-compose.yml (starting point)

```yaml
services:
  db:
    image: postgres:16
    restart: unless-stopped
    environment:
      POSTGRES_USER: kongosa
      POSTGRES_PASSWORD: ${DB_PASSWORD}
      POSTGRES_DB: kongosa
    volumes:
      - dbdata:/var/lib/postgresql/data

  server:
    build: ./server
    restart: unless-stopped
    env_file: .env
    environment:
      DATABASE_URL: postgres://kongosa:${DB_PASSWORD}@db:5432/kongosa
    depends_on: [db]
    volumes:
      - uploads:/app/uploads

  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ['80:80', '443:443']
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile
      - caddydata:/data
    depends_on: [server]

  coturn:
    image: coturn/coturn
    restart: unless-stopped
    network_mode: host
    command: >
      -n --realm=kongosa.example.com --use-auth-secret
      --static-auth-secret=${TURN_SECRET} --listening-port=3478
      --min-port=49160 --max-port=49200 --fingerprint
      --no-multicast-peers --no-cli
      --denied-peer-ip=10.0.0.0-10.255.255.255
      --denied-peer-ip=172.16.0.0-172.31.255.255
      --denied-peer-ip=192.168.0.0-192.168.255.255

volumes: { dbdata: {}, uploads: {}, caddydata: {} }
```

Open the firewall for 80, 443, 3478 (TCP and UDP) and the TURN relay range 49160 to 49200 (UDP). For TURN over TLS, add certificates and port 5349.

## Caddyfile

```text
kongosa.example.com {
  encode gzip
  reverse_proxy server:3000
}
```

Caddy gets and renews HTTPS certificates automatically and proxies WebSocket upgrades. Add security headers here (HSTS, Content-Security-Policy, `X-Content-Type-Options`, `Referrer-Policy`).

## Server Dockerfile outline

Multi-stage build: install dependencies, build the client into `client/dist`, build the server, and run the server as a non-root user with `NODE_ENV=production`. The server serves `client/dist` and `/uploads`.

## Migrations

Run `npm run migrate` as a separate step on each deploy (or on server start). Take a backup before a migration that changes or drops data.

## Backups

- Daily `pg_dump` to storage off the server; keep at least 7 daily and 4 weekly copies.
- Back up the `uploads` volume (or use object storage with versioning).
- Test a restore before launch and every quarter.

## Uploads in production

Move from local disk to an S3-compatible bucket (for example Cloudflare R2 or Backblaze B2) and serve through a CDN. Keep the `/uploads/<random>` URL shape.

## Monitoring

- Uptime check on `GET /api/health`.
- Structured logs; alert on error rate.
- Metrics: connected sockets, messages per minute, upload failures, push failures, TURN usage.

## Release checklist

- [ ] Domain points to the server; HTTPS works; HTTP redirects to HTTPS.
- [ ] `JWT_SECRET`, `DB_PASSWORD`, VAPID keys and `TURN_SECRET` are unique and not default.
- [ ] Migrations applied; backup job running; restore tested.
- [ ] Manifest and icons load; the app is installable on Android and desktop; iOS install hint works.
- [ ] Push delivered to an installed Android app; to an iOS Home Screen app.
- [ ] A video call connects between two phones on different mobile networks through TURN.
- [ ] Rate limits, upload limits and security headers verified.
- [ ] Privacy policy and terms published.
- [ ] Closed beta of at least 20 users for a week, main bugs fixed.

## Scaling later

Run several server processes behind a load balancer with Redis pub/sub for WebSocket fan-out, move uploads to object storage, use a managed PostgreSQL, and run TURN on its own host.
