-- migration: create mou_invites table for invite tracking
CREATE TABLE IF NOT EXISTS mou_invites (
  invite_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id TEXT NOT NULL,
  party_id INTEGER NOT NULL,
  channel VARCHAR(20) NOT NULL,
  recipient VARCHAR(320) NOT NULL,
  link TEXT NOT NULL,
  token TEXT UNIQUE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending',
  delivery_id TEXT,
  message TEXT,
  expires_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  INDEX idx_mou_invites_mou_id (mou_id),
  INDEX idx_mou_invites_party_id (party_id),
  INDEX idx_mou_invites_token (token)
);
