-- ============================================================================
-- PHASE 6: MOU EDITOR & TEMPLATE ENGINE (Migration 006)
-- ============================================================================

-- Templates: User-owned document blueprints
CREATE TABLE IF NOT EXISTS templates (
  template_id   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id      UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  tenant_id     UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  title         VARCHAR(500) NOT NULL,
  description   TEXT,
  category      VARCHAR(100),              -- 'NDA', 'Service Agreement', 'Partnership', etc.
  content_html  TEXT NOT NULL DEFAULT '',  -- the editable document as sanitized HTML
  visibility    VARCHAR(20) NOT NULL DEFAULT 'private'
    CHECK (visibility IN ('private', 'workspace', 'public')),
  is_ai_generated BOOLEAN DEFAULT false,
  fork_count    INT DEFAULT 0,             -- how many times this was forked
  source_template_id UUID REFERENCES templates(template_id) ON DELETE SET NULL, -- if forked
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_templates_owner_id ON templates (owner_id);
CREATE INDEX IF NOT EXISTS idx_templates_tenant_id ON templates (tenant_id);
CREATE INDEX IF NOT EXISTS idx_templates_visibility ON templates (visibility);
CREATE INDEX IF NOT EXISTS idx_templates_category ON templates (category);

-- MOU Content: The editable body of an MOU (separate from metadata)
-- This keeps the mous table light while allowing rich HTML content
ALTER TABLE IF EXISTS mous
  ADD COLUMN IF NOT EXISTS content_html TEXT,
  ADD COLUMN IF NOT EXISTS source_template_id UUID REFERENCES templates(template_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS edit_locked BOOLEAN NOT NULL DEFAULT false;

-- Version History: Snapshot on every significant save
CREATE TABLE IF NOT EXISTS mou_versions (
  version_id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id        UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  content_html  TEXT NOT NULL,
  version_label VARCHAR(100),              -- e.g. "Draft v1", "After Party B Review"
  saved_by      UUID NOT NULL REFERENCES app_users(user_id) ON DELETE RESTRICT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mou_versions_mou_id ON mou_versions (mou_id);
CREATE INDEX IF NOT EXISTS idx_mou_versions_created_at ON mou_versions (mou_id, created_at DESC);

-- Clause Flags: Party-level objections to specific clauses
CREATE TABLE IF NOT EXISTS clause_flags (
  flag_id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id          UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  flagged_by      UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  clause_ref      VARCHAR(255) NOT NULL,   -- e.g. "clause-7" or a hash of the clause text
  clause_snippet  TEXT,                    -- first 200 chars of the flagged clause
  reason          TEXT NOT NULL,
  status          VARCHAR(50) NOT NULL DEFAULT 'open'
    CHECK (status IN ('open', 'resolved', 'withdrawn')),
  ai_suggestion   TEXT,                    -- M-Guru's compromise suggestion
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_clause_flags_mou_id ON clause_flags (mou_id);
CREATE INDEX IF NOT EXISTS idx_clause_flags_status ON clause_flags (status);
