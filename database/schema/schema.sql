-- MOU-Guru Database Schema (PostgreSQL / Supabase)
-- Designed for Phase 3: Autonomous Agent Layer
-- Single source of truth - all table definitions in one file
-- ============================================================================
-- MULTI-TENANT: TENANTS (Root B2B Entity)
-- Every organization using MOU-Guru is a Tenant.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tenants (
  tenant_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  domain VARCHAR(255) UNIQUE,
  organization_type VARCHAR(100),
  subscription_tier VARCHAR(50) NOT NULL DEFAULT 'free'
    CHECK (subscription_tier IN ('free', 'pro', 'enterprise')),
  billing_model VARCHAR(50) NOT NULL DEFAULT 'free'
    CHECK (billing_model IN ('free', 'pay_per_document', 'subscription')),
  industry VARCHAR(100),
  country VARCHAR(100),
  contact_phone VARCHAR(50),
  contact_email VARCHAR(255),
  wallet_balance INT NOT NULL DEFAULT 0,
  preferred_language VARCHAR(8) DEFAULT 'en',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_tenants_domain ON tenants (domain);
CREATE INDEX IF NOT EXISTS idx_tenants_is_active ON tenants (is_active);
CREATE INDEX IF NOT EXISTS idx_tenants_billing_model ON tenants (billing_model);
CREATE INDEX IF NOT EXISTS idx_tenants_preferred_language ON tenants (preferred_language);

CREATE TABLE IF NOT EXISTS wallet_transactions (
  transaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  type VARCHAR(20) CHECK (type IN ('deposit', 'deduction')),
  amount INT NOT NULL,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_wallet_tx_tenant_id ON wallet_transactions (tenant_id);

CREATE TABLE IF NOT EXISTS wallet_topup_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  checkout_request_id VARCHAR(255) UNIQUE NOT NULL,
  merchant_request_id VARCHAR(255),
  phone_number VARCHAR(20) NOT NULL,
  amount INT NOT NULL,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  mpesa_receipt_number VARCHAR(100),
  result_desc TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  completed_at TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_wallet_topup_tenant_id ON wallet_topup_transactions (tenant_id);
CREATE INDEX IF NOT EXISTS idx_wallet_topup_checkout ON wallet_topup_transactions (checkout_request_id);

-- ============================================================================
-- USERS & AUTHENTICATION (RBAC Foundation)
-- ============================================================================

CREATE TABLE IF NOT EXISTS app_users (
  user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  full_name VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255),
  auth_provider VARCHAR(50) DEFAULT 'email',
  provider_id VARCHAR(255),
  role VARCHAR(50) NOT NULL CHECK (role IN ('superadmin', 'admin', 'editor', 'viewer', 'signatory', 'guest_collaborator')),
  tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  department_id UUID,
  preferred_language VARCHAR(8) DEFAULT NULL,
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users (email);
CREATE INDEX IF NOT EXISTS idx_app_users_tenant_id ON app_users (tenant_id);
CREATE INDEX IF NOT EXISTS idx_app_users_department_id ON app_users (department_id);
CREATE INDEX IF NOT EXISTS idx_app_users_is_active ON app_users (is_active);

-- ============================================================================
-- PASSKEYS (WebAuthn / FIDO2)
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_passkeys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  credential_id TEXT UNIQUE NOT NULL,
  public_key BYTEA NOT NULL,
  counter BIGINT NOT NULL DEFAULT 0,
  device_name VARCHAR(255) DEFAULT 'Unnamed Passkey',
  transports TEXT DEFAULT 'internal',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_used_at TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_user_passkeys_user_id ON user_passkeys (user_id);
CREATE INDEX IF NOT EXISTS idx_user_passkeys_credential_id ON user_passkeys (credential_id);

-- ============================================================================
-- DEPARTMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS departments (
  department_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  description TEXT,
  manager_id UUID,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id, name)
);
CREATE INDEX IF NOT EXISTS idx_departments_tenant_id ON departments (tenant_id);
CREATE INDEX IF NOT EXISTS idx_departments_manager_id ON departments (manager_id);

ALTER TABLE IF EXISTS app_users
  ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP;

-- ============================================================================
-- LEGAL STATUTES (RAG Knowledge Base)
-- Verified, jurisdiction-specific law for AI-grounded analysis.
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_statutes (
  statute_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction TEXT NOT NULL DEFAULT 'Kenya',
  act_title TEXT NOT NULL,
  part_title TEXT,
  section_title TEXT NOT NULL,
  section_number TEXT,
  content TEXT NOT NULL,
  keywords TEXT[] DEFAULT '{}',
  search_vector TSVECTOR,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_legal_statutes_jurisdiction ON legal_statutes (jurisdiction);
CREATE INDEX IF NOT EXISTS idx_legal_statutes_act_title ON legal_statutes (act_title);
CREATE INDEX IF NOT EXISTS idx_legal_statutes_search ON legal_statutes USING GIN (search_vector);

-- Auto-update search_vector on insert/update
CREATE OR REPLACE FUNCTION legal_statutes_search_vector_update() RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector :=
    setweight(to_tsvector('english', COALESCE(NEW.act_title, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.section_title, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.part_title, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(NEW.content, '')), 'C') ||
    setweight(to_tsvector('english', COALESCE(array_to_string(NEW.keywords, ' '), '')), 'D');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS tsvector_update ON legal_statutes;
CREATE TRIGGER tsvector_update
  BEFORE INSERT OR UPDATE ON legal_statutes
  FOR EACH ROW
  EXECUTE FUNCTION legal_statutes_search_vector_update();
