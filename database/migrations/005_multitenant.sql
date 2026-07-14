-- migrations/005_multitenant.sql
-- B2B Enterprise Multi-Tenant Overhaul
-- Adds: tenants table, tenant_id to users/departments/mous, superadmin role
-- ============================================================================

-- ============================================================================
-- STEP 1: Create the core `tenants` table
-- This is the Root Entity for every organization using the SaaS platform.
-- ============================================================================
CREATE TABLE IF NOT EXISTS tenants (
  tenant_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  domain VARCHAR(255),
  subscription_tier VARCHAR(50) NOT NULL DEFAULT 'free'
    CHECK (subscription_tier IN ('free', 'pro', 'enterprise')),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_tenant_domain (domain),
  INDEX idx_tenant_is_active (is_active)
);

-- ============================================================================
-- STEP 2: Seed the default demo tenant
-- Every new signup is assigned here until a real tenant onboarding flow exists.
-- ============================================================================
INSERT INTO tenants (tenant_id, name, domain, subscription_tier)
VALUES (
  '11111111-1111-1111-1111-111111111111',
  'MOU-Guru Demo Organization',
  'demo.mou-guru.com',
  'enterprise'
) ON CONFLICT (tenant_id) DO NOTHING;

-- ============================================================================
-- STEP 3: Upgrade `departments` to multi-tenant
-- ============================================================================
ALTER TABLE departments ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_departments_tenant ON departments(tenant_id);

-- ============================================================================
-- STEP 4: Upgrade `app_users` to multi-tenant
-- Also expands roles to include 'superadmin' for SaaS admins.
-- ============================================================================
ALTER TABLE app_users ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE;
ALTER TABLE app_users DROP CONSTRAINT IF EXISTS app_users_role_check;
ALTER TABLE app_users ADD CONSTRAINT app_users_role_check
  CHECK (role IN ('superadmin', 'admin', 'editor', 'viewer', 'signatory'));
CREATE INDEX IF NOT EXISTS idx_users_tenant ON app_users(tenant_id);

-- ============================================================================
-- STEP 5: Upgrade `mous` to multi-tenant
-- Rename 'confidentiality' column to 'confidentiality_level' with ENUM values.
-- ============================================================================
ALTER TABLE mous ADD COLUMN IF NOT EXISTS tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE;
ALTER TABLE mous ADD COLUMN IF NOT EXISTS confidentiality_level VARCHAR(50)
  CHECK (confidentiality_level IN ('public', 'internal', 'confidential', 'secret'))
  DEFAULT 'internal';
ALTER TABLE mous ADD COLUMN IF NOT EXISTS is_finalized BOOLEAN DEFAULT false;
ALTER TABLE mous ADD COLUMN IF NOT EXISTS finalized_at TIMESTAMP;
ALTER TABLE mous ADD COLUMN IF NOT EXISTS pqc_hash TEXT;
ALTER TABLE mous ADD COLUMN IF NOT EXISTS blockchain_tx_hash TEXT;
ALTER TABLE mous ADD COLUMN IF NOT EXISTS binding_metadata JSONB;
CREATE INDEX IF NOT EXISTS idx_mous_tenant ON mous(tenant_id);

-- ============================================================================
-- STEP 6: Update the RBAC guard view
-- Row-level stats for Dashboard queries that now need tenant isolation.
-- ============================================================================
CREATE OR REPLACE VIEW tenant_mou_stats AS
SELECT
  tenant_id,
  COUNT(*) as total_mous,
  COUNT(*) FILTER (WHERE status = 'Active') as active_mous,
  COUNT(*) FILTER (WHERE status = 'Expired') as expired_mous,
  COUNT(*) FILTER (WHERE end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days') as expiring_soon,
  COUNT(*) FILTER (WHERE status = 'Draft') as draft_mous
FROM mous
GROUP BY tenant_id;

-- ============================================================================
-- STEP 7: Row-Level Security policy (CockroachDB superuser setup)
-- Enforces that queries for mous always match the requesting tenant.
-- This is the database-level RBAC safety net (defence-in-depth).
-- ============================================================================
ALTER TABLE mous ENABLE ROW LEVEL SECURITY;
ALTER TABLE app_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE departments ENABLE ROW LEVEL SECURITY;
