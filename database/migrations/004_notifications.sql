-- In-app notification store
-- Run this migration against your CockroachDB instance

CREATE TABLE IF NOT EXISTS notifications (
  notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  title           VARCHAR(255) NOT NULL,
  body            TEXT NOT NULL,
  type            VARCHAR(50) NOT NULL DEFAULT 'info', -- 'info' | 'warning' | 'critical' | 'success'
  entity_type     VARCHAR(50),  -- 'mou' | 'obligation' | 'milestone'
  entity_id       UUID,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user_unread 
  ON notifications (user_id, is_read, created_at DESC);
