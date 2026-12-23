-- Align production columns used by the current tenant and comment models.
ALTER TABLE tenants
  ADD COLUMN IF NOT EXISTS description TEXT;

ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

ALTER TABLE mou_comments
  ADD COLUMN IF NOT EXISTS author_party_id UUID
    REFERENCES parties(party_id) ON DELETE SET NULL;

ALTER TABLE mou_comments
  ADD COLUMN IF NOT EXISTS clause_reference VARCHAR(100);

ALTER TABLE mou_comments
  ADD COLUMN IF NOT EXISTS read_by UUID[];
