-- Migration: 011_add_tenant_preferred_language.sql
-- Adds preferred_language column to tenants for workspace-level language preference

ALTER TABLE tenants
  ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(8) DEFAULT 'en';

CREATE INDEX IF NOT EXISTS idx_tenants_preferred_language
  ON tenants (preferred_language);
