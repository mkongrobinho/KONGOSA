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
