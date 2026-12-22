# Database

PostgreSQL 16. Plain SQL migrations in `server/migrations/`, applied in filename order by a small runner that records applied files in a `schema_migrations` table. Never edit an applied migration; add a new one.

## Entity relationships

```mermaid
erDiagram
  users ||--o{ chat_members : joins
  chats ||--o{ chat_members : has
  chats ||--o{ messages : contains
  users ||--o{ messages : sends
  users ||--o{ push_subscriptions : owns
```

## Schema (migration 0001_init.sql)

```sql
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username      TEXT NOT NULL UNIQUE CHECK (username ~ '^[a-z0-9_]{3,24}$'),
  display_name  TEXT NOT NULL CHECK (char_length(display_name) BETWEEN 1 AND 40),
  password_hash TEXT NOT NULL,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE chats (
  id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  type       TEXT NOT NULL CHECK (type IN ('direct', 'group')),
  name       TEXT CHECK (name IS NULL OR char_length(name) BETWEEN 1 AND 60),
  direct_key TEXT UNIQUE,
  created_by UUID REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((type = 'group' AND name IS NOT NULL AND direct_key IS NULL)
      OR (type = 'direct' AND direct_key IS NOT NULL))
);

CREATE TABLE chat_members (
  chat_id           UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  user_id           UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role              TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'admin')),
  joined_at         TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_read_id      BIGINT NOT NULL DEFAULT 0,
  last_delivered_id BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (chat_id, user_id)
);
CREATE INDEX idx_chat_members_user ON chat_members(user_id);

CREATE TABLE messages (
  id         BIGSERIAL PRIMARY KEY,
  chat_id    UUID NOT NULL REFERENCES chats(id) ON DELETE CASCADE,
  sender_id  UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  client_id  UUID NOT NULL,
  kind       TEXT NOT NULL DEFAULT 'text' CHECK (kind IN ('text', 'image', 'file', 'audio')),
  body       TEXT CHECK (body IS NULL OR char_length(body) <= 4000),
  file_url   TEXT,
  file_name  TEXT,
  file_mime  TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (sender_id, client_id),
  CHECK ((kind = 'text' AND body IS NOT NULL AND file_url IS NULL)
      OR (kind <> 'text' AND file_url IS NOT NULL))
);
CREATE INDEX idx_messages_chat ON messages(chat_id, id DESC);

CREATE TABLE push_subscriptions (
  id         BIGSERIAL PRIMARY KEY,
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint   TEXT NOT NULL UNIQUE,
  data       JSONB NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX idx_push_user ON push_subscriptions(user_id);
```

## Rules

- `direct_key` is the two user ids sorted and joined with `:`. Its unique constraint means a pair can never have two direct chats.
- `messages.id` orders and pages messages. Never order by time.
- `(sender_id, client_id)` is unique so a resent message is stored once.
- A voice note is `kind = 'audio'` with a `file_url`. `body` may hold an optional caption.
- `last_read_id` and `last_delivered_id` are watermarks: "everything up to this message id".

## Key queries

### Insert a message idempotently

```sql
INSERT INTO messages (chat_id, sender_id, client_id, kind, body, file_url, file_name, file_mime)
VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
ON CONFLICT (sender_id, client_id) DO NOTHING
RETURNING *;
-- no row returned: the message already exists
SELECT * FROM messages WHERE sender_id = $2 AND client_id = $3;
```

### History page

```sql
-- older messages (scrolling up)
SELECT * FROM messages WHERE chat_id = $1 AND id < $2 ORDER BY id DESC LIMIT $3;
-- newer messages (sync after reconnect)
SELECT * FROM messages WHERE chat_id = $1 AND id > $2 ORDER BY id ASC LIMIT $3;
```

### Chat list with unread counts

```sql
SELECT c.id, c.type, c.name,
  (SELECT row_to_json(m) FROM (
     SELECT id, kind, body, sender_id AS "senderId", created_at AS "createdAt"
       FROM messages WHERE chat_id = c.id ORDER BY id DESC LIMIT 1) m) AS "lastMessage",
  (SELECT count(*) FROM messages m
    WHERE m.chat_id = c.id AND m.id > me.last_read_id AND m.sender_id <> $1)::int AS unread
FROM chats c
JOIN chat_members me ON me.chat_id = c.id AND me.user_id = $1
ORDER BY COALESCE((SELECT max(created_at) FROM messages WHERE chat_id = c.id), c.created_at) DESC;
```

Members (with their watermarks) are loaded in a second query for the returned chat ids.

### Advance a watermark

```sql
UPDATE chat_members SET last_read_id = GREATEST(last_read_id, $3)
 WHERE chat_id = $1 AND user_id = $2;
-- same for last_delivered_id
```

### Ticks for the sender

A message shows **delivered** when every other member has `last_delivered_id >= message id`, and **read** when every other member has `last_read_id >= message id`. The client computes this from the member watermarks it receives (`GET /api/chats` and the `delivered` and `read` events).

## Migrations

- Files are named `0001_init.sql`, `0002_add_x.sql`, and so on.
- The runner takes a lock, runs each unapplied file in a transaction, and records it.
- Migrations run on server start in development and as a separate step in production.

## Backups and retention

- Daily `pg_dump` stored off the server; test a restore before launch and every quarter.
- Messages are kept until a user deletes their account (cascade deletes their messages and memberships). Uploaded files of deleted messages are removed by a cleanup job (post-MVP).
- Do not store plain-text passwords, tokens or push payloads.
