-- Migration: 013_create_tenant_settings_table.sql
-- Creates tenant_settings table used for per-tenant configuration storage

CREATE TABLE IF NOT EXISTS tenant_settings (
  setting_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  category VARCHAR(100) NOT NULL,
  key VARCHAR(100) NOT NULL,
  value JSONB DEFAULT '{}'::jsonb,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (tenant_id, category, key)
);

CREATE INDEX IF NOT EXISTS idx_tenant_settings_tenant_category ON tenant_settings (tenant_id, category);
