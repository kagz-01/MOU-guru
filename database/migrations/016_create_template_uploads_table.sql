-- Migration 016: create template uploads audit table

CREATE TABLE IF NOT EXISTS template_uploads (
  upload_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE SET NULL,
  file_name TEXT NOT NULL,
  storage_url TEXT NOT NULL,
  mime_type TEXT,
  file_size BIGINT NOT NULL,
  parsed_text TEXT,
  normalized_json JSONB,
  ai_used BOOLEAN NOT NULL DEFAULT false,
  ai_error TEXT,
  source_template_id UUID REFERENCES templates(template_id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_template_uploads_owner_id ON template_uploads (owner_id);
CREATE INDEX IF NOT EXISTS idx_template_uploads_tenant_id ON template_uploads (tenant_id);
CREATE INDEX IF NOT EXISTS idx_template_uploads_source_template_id ON template_uploads (source_template_id);
