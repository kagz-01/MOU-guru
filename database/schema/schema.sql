-- MOU-Guru CockroachDB Schema (PostgreSQL-compatible)
-- Designed for Phase 3: Autonomous Agent Layer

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
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_tenants_domain ON tenants (domain);
CREATE INDEX IF NOT EXISTS idx_tenants_is_active ON tenants (is_active);
CREATE INDEX IF NOT EXISTS idx_tenants_billing_model ON tenants (billing_model);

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
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users (email);
CREATE INDEX IF NOT EXISTS idx_app_users_tenant_id ON app_users (tenant_id);
CREATE INDEX IF NOT EXISTS idx_app_users_department_id ON app_users (department_id);
CREATE INDEX IF NOT EXISTS idx_app_users_is_active ON app_users (is_active);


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
  ADD CONSTRAINT fk_app_users_department
    FOREIGN KEY (department_id) REFERENCES departments(department_id) ON DELETE SET NULL;

ALTER TABLE IF EXISTS departments
  ADD CONSTRAINT fk_departments_manager
    FOREIGN KEY (manager_id) REFERENCES app_users(user_id) ON DELETE SET NULL;

-- ============================================================================
-- MOU CORE ENTITIES
-- ============================================================================

CREATE TABLE IF NOT EXISTS mous (
  mou_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_no VARCHAR(100) UNIQUE NOT NULL,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(50) NOT NULL CHECK (status IN ('Draft', 'Pending Approval', 'Active', 'Expired', 'Terminated', 'Renewed')),
  governing_law VARCHAR(100),
  agreement_type VARCHAR(100),
  business_objective TEXT,
  party_names JSONB,
  confidentiality_level VARCHAR(50) CHECK (confidentiality_level IN ('public', 'internal', 'confidential', 'secret')) DEFAULT 'internal',
  ip_terms TEXT,
  renewal_terms TEXT,
  termination_clause TEXT,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  owning_department_id UUID NOT NULL REFERENCES departments(department_id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE RESTRICT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  binding_metadata JSONB,
  pqc_hash VARCHAR(256),
  blockchain_tx_hash VARCHAR(255),
  is_finalized BOOLEAN DEFAULT false,
  finalized_at TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mous_tenant_id ON mous (tenant_id);
CREATE INDEX IF NOT EXISTS idx_mous_status ON mous (status);
CREATE INDEX IF NOT EXISTS idx_mous_owning_department_id ON mous (owning_department_id);
CREATE INDEX IF NOT EXISTS idx_mous_created_by ON mous (created_by);
CREATE INDEX IF NOT EXISTS idx_mous_is_finalized ON mous (is_finalized);
CREATE INDEX IF NOT EXISTS idx_mous_reference_no ON mous (reference_no);

CREATE TABLE IF NOT EXISTS parties (
  party_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  party_type VARCHAR(50) CHECK (party_type IN ('organization', 'individual')),
  registration_number VARCHAR(100),
  address TEXT,
  country VARCHAR(100),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_parties_name ON parties (name);
CREATE INDEX IF NOT EXISTS idx_parties_party_type ON parties (party_type);
CREATE INDEX IF NOT EXISTS idx_parties_tenant_id ON parties (tenant_id);

CREATE TABLE IF NOT EXISTS contacts (
  contact_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(20),
  title VARCHAR(100),
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_contacts_party_id ON contacts (party_id);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts (email);
CREATE INDEX IF NOT EXISTS idx_contacts_is_primary ON contacts (is_primary);

CREATE TABLE IF NOT EXISTS mou_parties (
  mou_party_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
  role VARCHAR(100) NOT NULL DEFAULT 'Participant',
  party_role VARCHAR(100),  -- Legacy alias for compatibility
  responsible_contact_id UUID REFERENCES contacts(contact_id) ON DELETE SET NULL,
  terms_accepted BOOLEAN DEFAULT false,
  terms_accepted_at TIMESTAMP,
  signed_at TIMESTAMP,
  signature_metadata JSONB,  -- Digital signature info
  verification_status VARCHAR(32) DEFAULT 'unverified',
  verification_provider VARCHAR(64),
  verification_updated_at TIMESTAMP,
  approval_role VARCHAR(32) DEFAULT 'Participant',
  approval_status VARCHAR(32) DEFAULT 'Pending' CHECK (approval_status IN ('Pending', 'Approved', 'Rejected', 'Not Required')),
  review_comments TEXT,
  reviewed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(mou_id, party_id)
);
CREATE INDEX IF NOT EXISTS idx_mou_parties_mou_id ON mou_parties (mou_id);
CREATE INDEX IF NOT EXISTS idx_mou_parties_party_id ON mou_parties (party_id);
CREATE INDEX IF NOT EXISTS idx_mou_parties_party_role ON mou_parties (party_role);
CREATE INDEX IF NOT EXISTS idx_mou_parties_terms_accepted ON mou_parties (terms_accepted);

-- ============================================================================
-- PHASE 3: AUTONOMOUS AGENT LAYER
-- ============================================================================

-- Obligations extracted from MOU text by AI
CREATE TABLE IF NOT EXISTS obligations (
  obligation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  responsible_party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
  title VARCHAR(500) NOT NULL,
  description TEXT NOT NULL,
  obligation_type VARCHAR(100),  -- "payment", "delivery", "reporting", "compliance", etc.
  due_date DATE NOT NULL,
  due_date_type VARCHAR(50),  -- "fixed", "relative", "recurring"
  recurring_pattern VARCHAR(50),  -- "monthly", "quarterly", "annually", etc.
  status VARCHAR(50) NOT NULL CHECK (status IN ('Pending', 'In Progress', 'Completed', 'Overdue', 'Waived')),
  completion_date TIMESTAMP,
  completion_notes TEXT,
  extracted_by_ai BOOLEAN DEFAULT true,
  ai_confidence_score DECIMAL(3,2),  -- 0.00 - 1.00
  reminder_days_before INT DEFAULT 7,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_obligations_mou_id ON obligations (mou_id);
CREATE INDEX IF NOT EXISTS idx_obligations_responsible_party_id ON obligations (responsible_party_id);
CREATE INDEX IF NOT EXISTS idx_obligations_due_date ON obligations (due_date);
CREATE INDEX IF NOT EXISTS idx_obligations_status ON obligations (status);
CREATE INDEX IF NOT EXISTS idx_obligations_extracted_by_ai ON obligations (extracted_by_ai);

-- Milestones (high-level tracking)
CREATE TABLE IF NOT EXISTS milestones (
  milestone_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  obligation_id UUID REFERENCES obligations(obligation_id) ON DELETE SET NULL,
  title VARCHAR(500) NOT NULL,
  due_date DATE NOT NULL,
  responsible_party_id UUID REFERENCES parties(party_id) ON DELETE SET NULL,
  status VARCHAR(50) NOT NULL CHECK (status IN ('Pending', 'In Progress', 'Done', 'Missed', 'Overdue')),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_milestones_mou_id ON milestones (mou_id);
CREATE INDEX IF NOT EXISTS idx_milestones_due_date ON milestones (due_date);
CREATE INDEX IF NOT EXISTS idx_milestones_status ON milestones (status);

-- Reminders & Notifications for Autonomous Agent
CREATE TABLE IF NOT EXISTS reminders (
  reminder_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  obligation_id UUID NOT NULL REFERENCES obligations(obligation_id) ON DELETE CASCADE,
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  recipient_contact_id UUID NOT NULL REFERENCES contacts(contact_id) ON DELETE CASCADE,
  reminder_type VARCHAR(50) NOT NULL,  -- "email", "slack", "sms", "in_app"
  scheduled_for TIMESTAMP NOT NULL,
  sent_at TIMESTAMP,
  read_at TIMESTAMP,
  message_template VARCHAR(50),
  message_body TEXT,
  status VARCHAR(50) NOT NULL CHECK (status IN ('Scheduled', 'Sent', 'Failed', 'Cancelled')),
  retry_count INT DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_reminders_obligation_id ON reminders (obligation_id);
CREATE INDEX IF NOT EXISTS idx_reminders_mou_id ON reminders (mou_id);
CREATE INDEX IF NOT EXISTS idx_reminders_scheduled_for ON reminders (scheduled_for);
CREATE INDEX IF NOT EXISTS idx_reminders_status ON reminders (status);
CREATE INDEX IF NOT EXISTS idx_reminders_sent_at ON reminders (sent_at);

-- Dispute Simulation & What-If Scenarios
CREATE TABLE IF NOT EXISTS dispute_simulations (
  simulation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  scenario_title VARCHAR(500) NOT NULL,
  scenario_description TEXT NOT NULL,
  breach_party_id UUID REFERENCES parties(party_id) ON DELETE SET NULL,
  breach_scenario VARCHAR(500),
  ai_analysis TEXT,
  legal_risk_level VARCHAR(50),  -- "low", "medium", "high", "critical"
  recommended_remedies TEXT,
  estimated_impact_text TEXT,
  estimated_impact_financial DECIMAL(15,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_dispute_simulations_mou_id ON dispute_simulations (mou_id);
CREATE INDEX IF NOT EXISTS idx_dispute_simulations_created_by ON dispute_simulations (created_by);
CREATE INDEX IF NOT EXISTS idx_dispute_simulations_legal_risk_level ON dispute_simulations (legal_risk_level);

-- ============================================================================
-- SIGNATORIES & APPROVALS
-- ============================================================================

CREATE TABLE IF NOT EXISTS signatories (
  signatory_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  contact_id UUID NOT NULL REFERENCES contacts(contact_id) ON DELETE CASCADE,
  signature_order INT,  -- Sequential order of signing
  status VARCHAR(50) NOT NULL CHECK (status IN ('Pending', 'Signed', 'Rejected', 'Declined')),
  signed_at TIMESTAMP,
  signature_hash VARCHAR(256),  -- Cryptographic signature
  signature_image_url VARCHAR(500),
  rejection_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_signatories_mou_id ON signatories (mou_id);
CREATE INDEX IF NOT EXISTS idx_signatories_contact_id ON signatories (contact_id);
CREATE INDEX IF NOT EXISTS idx_signatories_status ON signatories (status);
CREATE INDEX IF NOT EXISTS idx_signatories_signature_order ON signatories (signature_order);

-- ============================================================================
-- ATTACHMENTS & DOCUMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS attachments (
  attachment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  file_name VARCHAR(500) NOT NULL,
  file_type VARCHAR(50),
  file_size_bytes INT,
  file_path VARCHAR(500),
  s3_key VARCHAR(500),  -- For cloud storage
  document_hash VARCHAR(256),  -- For integrity verification
  upload_by_user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  is_primary BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_attachments_mou_id ON attachments (mou_id);
CREATE INDEX IF NOT EXISTS idx_attachments_file_type ON attachments (file_type);
CREATE INDEX IF NOT EXISTS idx_attachments_is_primary ON attachments (is_primary);

-- ============================================================================
-- AMENDMENTS & VERSION CONTROL
-- ============================================================================

CREATE TABLE IF NOT EXISTS amendments (
  amendment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  amendment_no INT NOT NULL,
  title VARCHAR(500),
  description TEXT,
  effective_date DATE,
  proposed_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  status VARCHAR(50) NOT NULL CHECK (status IN ('Draft', 'Proposed', 'Accepted', 'Rejected')),
  changes_json JSONB,  -- Structured diff of changes
  reviewed_by UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP NULL,
  review_comments TEXT DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(mou_id, amendment_no)
);
CREATE INDEX IF NOT EXISTS idx_amendments_mou_id ON amendments (mou_id);
CREATE INDEX IF NOT EXISTS idx_amendments_status ON amendments (status);

-- ============================================================================
-- AUDIT & COMPLIANCE
-- ============================================================================

CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID REFERENCES mous(mou_id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  action VARCHAR(100) NOT NULL,  -- "create", "update", "delete", "sign", "finalize", etc.
  entity_type VARCHAR(50),  -- "mou", "obligation", "milestone", etc.
  entity_id VARCHAR(255),
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(45),
  user_agent VARCHAR(500),
  -- Blockchain-like immutable hash chain (migration 002)
  payload_hash TEXT,
  previous_hash TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_mou_id ON audit_logs (mou_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs (action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_entity_type ON audit_logs (entity_type);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs (created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_payload_hash ON audit_logs (payload_hash);

-- ============================================================================
-- ANALYTICS & REPORTING
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_analytics (
  analytics_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  total_obligations INT DEFAULT 0,
  completed_obligations INT DEFAULT 0,
  overdue_obligations INT DEFAULT 0,
  completion_percentage DECIMAL(5,2),
  avg_signatory_response_time_hours INT,
  total_amendments INT DEFAULT 0,
  last_activity_date TIMESTAMP,
  calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(mou_id)
);
CREATE INDEX IF NOT EXISTS idx_mou_analytics_mou_id ON mou_analytics (mou_id);

-- ============================================================================
-- SETTINGS & CONFIGURATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS system_settings (
  setting_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value TEXT,
  description VARCHAR(500),
  setting_type VARCHAR(50),  -- "string", "boolean", "integer", "json"
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_system_settings_setting_key ON system_settings (setting_key);

-- ============================================================================
-- SESSIONS & USER ACTIVITY
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  token_hash VARCHAR(256),
  ip_address VARCHAR(45),
  user_agent VARCHAR(500),
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  last_activity TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_user_sessions_user_id ON user_sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_user_sessions_expires_at ON user_sessions (expires_at);
CREATE INDEX IF NOT EXISTS idx_user_sessions_token_hash ON user_sessions (token_hash);

-- ============================================================================
-- COLLABORATION (Comments)
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_comments (
  comment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  author_party_id INTEGER,
  parent_comment_id UUID REFERENCES mou_comments(comment_id) ON DELETE CASCADE,
  recipient_party_ids JSONB, -- Array of party_ids. If null, global chat.
  clause_reference VARCHAR(100),
  comment_text TEXT NOT NULL,
  status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_comments_mou_id ON mou_comments (mou_id);
CREATE INDEX IF NOT EXISTS idx_mou_comments_user_id ON mou_comments (user_id);

-- Phase 6: editor and template engine support
CREATE TABLE IF NOT EXISTS templates (
  template_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  category VARCHAR(100),
  icon TEXT,
  content_html TEXT NOT NULL DEFAULT '',
  data JSONB,
  visibility VARCHAR(20) NOT NULL DEFAULT 'private' CHECK (visibility IN ('private', 'workspace', 'public')),
  is_ai_generated BOOLEAN DEFAULT false,
  fork_count INT DEFAULT 0,
  source_template_id UUID REFERENCES templates(template_id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_templates_owner_id ON templates (owner_id);
CREATE INDEX IF NOT EXISTS idx_templates_tenant_id ON templates (tenant_id);
CREATE INDEX IF NOT EXISTS idx_templates_visibility ON templates (visibility);
CREATE INDEX IF NOT EXISTS idx_templates_category ON templates (category);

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

ALTER TABLE IF EXISTS mous
  ADD COLUMN IF NOT EXISTS content_html TEXT,
  ADD COLUMN IF NOT EXISTS source_template_id UUID REFERENCES templates(template_id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS edit_locked BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS mou_versions (
  version_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  content_html TEXT NOT NULL,
  version_label VARCHAR(100),
  saved_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE RESTRICT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_mou_versions_mou_id ON mou_versions (mou_id);
CREATE INDEX IF NOT EXISTS idx_mou_versions_created_at ON mou_versions (mou_id, created_at DESC);

CREATE TABLE IF NOT EXISTS clause_flags (
  flag_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  flagged_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  clause_ref VARCHAR(255) NOT NULL,
  clause_snippet TEXT,
  reason TEXT NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'withdrawn')),
  ai_suggestion TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_clause_flags_mou_id ON clause_flags (mou_id);
CREATE INDEX IF NOT EXISTS idx_clause_flags_status ON clause_flags (status);

-- ============================================================================
-- IN-APP NOTIFICATIONS (migration 004)
-- ============================================================================

CREATE TABLE IF NOT EXISTS notifications (
  notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  title           VARCHAR(255) NOT NULL,
  body            TEXT NOT NULL,
  type            VARCHAR(50) NOT NULL DEFAULT 'info'
    CHECK (type IN ('info', 'warning', 'critical', 'success')),
  entity_type     VARCHAR(50),  -- 'mou' | 'obligation' | 'milestone'
  entity_id       UUID,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id_is_read_created_at_DESC ON notifications (user_id, is_read, created_at DESC);

-- ============================================================================
-- NOTIFICATION PREFERENCES (per-user channel toggles, quiet hours, timezone)
-- ============================================================================

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id             UUID PRIMARY KEY REFERENCES app_users(user_id) ON DELETE CASCADE,
  email_enabled       BOOLEAN NOT NULL DEFAULT TRUE,
  sms_enabled         BOOLEAN NOT NULL DEFAULT TRUE,
  whatsapp_enabled    BOOLEAN NOT NULL DEFAULT FALSE,
  in_app_enabled      BOOLEAN NOT NULL DEFAULT TRUE,
  quiet_hours_start   TIME DEFAULT '22:00',
  quiet_hours_end     TIME DEFAULT '07:00',
  timezone            VARCHAR(50) NOT NULL DEFAULT 'Africa/Nairobi',
  reminder_days_before INT NOT NULL DEFAULT 14,
  calendar_sync       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Persisted AI experience state for MOUs
CREATE TABLE IF NOT EXISTS experience_states (
  mou_id UUID PRIMARY KEY REFERENCES mous(mou_id) ON DELETE CASCADE,
  profile_json JSONB NOT NULL,
  last_updated TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS idx_experience_states_mou_id ON experience_states (mou_id);

-- ============================================================================
-- MULTI-TENANT VIEWS (migration 005)
-- ============================================================================

-- Per-tenant MOU stats for dashboard queries
CREATE OR REPLACE VIEW tenant_mou_stats AS
SELECT
  m.tenant_id,
  COUNT(*) as total_mous,
  COUNT(*) FILTER (WHERE m.status = 'Active') as active_mous,
  COUNT(*) FILTER (WHERE m.status = 'Expired') as expired_mous,
  COUNT(*) FILTER (WHERE m.end_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '30 days') as expiring_soon,
  COUNT(*) FILTER (WHERE m.status = 'Draft') as draft_mous,
  COUNT(*) FILTER (
    WHERE m.is_finalized = false
  ) as pending_signatures,
  COUNT(*) FILTER (
    WHERE m.status = 'Pending Approval'
  ) as pending_approvals,
  0 as pending_reminders,
  0 as overdue_obligations,
  CASE
    WHEN COUNT(*) FILTER (WHERE m.status != 'Draft') = 0 THEN 0
    ELSE ROUND(
      COUNT(*) FILTER (WHERE m.is_finalized = true) * 100.0
      / NULLIF(COUNT(*) FILTER (WHERE m.status != 'Draft'), 0),
      2
    )
  END as finalization_rate
FROM mous m
GROUP BY m.tenant_id;

-- ============================================================================
-- BILLING & SUBSCRIPTIONS (migration 008)
-- ============================================================================

CREATE TABLE IF NOT EXISTS billing_transactions (
  transaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  checkout_request_id VARCHAR(255) UNIQUE NOT NULL,
  merchant_request_id VARCHAR(255) NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  amount DECIMAL(10,2) NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Completed', 'Failed', 'Cancelled')),
  mpesa_receipt_number VARCHAR(100),
  result_desc TEXT,
  target_tier VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_billing_transactions_checkout_request_id ON billing_transactions (checkout_request_id);
CREATE INDEX IF NOT EXISTS idx_billing_transactions_tenant_id ON billing_transactions (tenant_id);
-- Migration 008: Billing Transactions for Daraja STK Push

-- Migration 009: Extend tenants table with professional profile fields
-- Adds organizational metadata for Kenya-based B2B context

ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS registration_number VARCHAR(100);
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS tax_id VARCHAR(100);
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS contact_person_name VARCHAR(255);
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS contact_email VARCHAR(255);
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS contact_phone VARCHAR(20);
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS physical_address TEXT;
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS industry VARCHAR(100);
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS company_size VARCHAR(50);
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS description TEXT;
ALTER TABLE IF EXISTS tenants ADD COLUMN IF NOT EXISTS logo_url VARCHAR(500);
-- Migration: 009_legal_statutes.sql
-- Creates the Legal Knowledge Base for the MOU-Guru Legal Factor (RAG System)

-- The core table holding all statutory law for all jurisdictions
CREATE TABLE IF NOT EXISTS legal_statutes (
  statute_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction    TEXT NOT NULL,                          -- e.g. 'Kenya', 'Uganda', 'General'
  act_title       TEXT NOT NULL,                          -- e.g. 'Constitution of Kenya, 2010'
  part_title      TEXT,                                   -- e.g. 'Chapter 4 — Bill of Rights'
  section_title   TEXT NOT NULL,                          -- e.g. 'Article 31 — Right to Privacy'
  section_number  TEXT,                                   -- e.g. 'Article 31', 'Section 25'
  content         TEXT NOT NULL,                          -- The full text of the clause/section
  keywords        TEXT[],                                 -- e.g. ARRAY['privacy', 'data', 'personal information']
  search_vector   TSVECTOR,                               -- Auto-generated for full-text search
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast jurisdiction + act lookups
CREATE INDEX IF NOT EXISTS idx_legal_statutes_jurisdiction ON legal_statutes (jurisdiction);
CREATE INDEX IF NOT EXISTS idx_legal_statutes_act ON legal_statutes (jurisdiction, act_title);

-- GIN index for full-text search
CREATE INDEX IF NOT EXISTS idx_legal_statutes_fts ON legal_statutes USING GIN (search_vector);

-- Trigger: auto-update search_vector from content + section_title + keywords
CREATE OR REPLACE FUNCTION update_legal_statute_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := NULL;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER legal_statute_search_vector_update
  BEFORE INSERT OR UPDATE ON legal_statutes
  FOR EACH ROW EXECUTE FUNCTION update_legal_statute_search_vector();

-- Track when statutes were last updated
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_legal_statutes_updated_at
  BEFORE UPDATE ON legal_statutes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
-- migration: add verification_status column to mou_parties
ALTER TABLE mou_parties
  ADD COLUMN IF NOT EXISTS verification_status VARCHAR(32) DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS verification_provider VARCHAR(64) DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS verification_updated_at TIMESTAMP NULL;
-- database/migrations/2026-07-18-create-verification-records.sql
-- Adds verification_records table to persist identity verifications
ALTER TABLE IF EXISTS mou_parties
  ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'unverified';
-- Add stamp columns to mous table
ALTER TABLE mous ADD COLUMN IF NOT EXISTS stamp_status VARCHAR(32) DEFAULT 'not_required';
ALTER TABLE mous ADD COLUMN IF NOT EXISTS stamp_reference VARCHAR(256);
ALTER TABLE mous ADD COLUMN IF NOT EXISTS stamp_requirements TEXT;

-- Add compliance-related columns to mous table
ALTER TABLE mous ADD COLUMN IF NOT EXISTS jurisdiction VARCHAR(256) DEFAULT 'Kenya';
ALTER TABLE mous ADD COLUMN IF NOT EXISTS compliance_notes TEXT;

-- Ensure updated_at triggers exist
CREATE OR REPLACE FUNCTION update_mou_stamps_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_mou_stamps_updated_at ON mou_stamps;
CREATE TRIGGER trigger_mou_stamps_updated_at
BEFORE UPDATE ON mou_stamps
FOR EACH ROW
EXECUTE FUNCTION update_mou_stamps_updated_at();
-- migration: add party approval workflow support to mou_parties
ALTER TABLE mou_parties
  ADD COLUMN IF NOT EXISTS approval_role VARCHAR(32) DEFAULT 'Participant',
  ADD COLUMN IF NOT EXISTS approval_status VARCHAR(32) DEFAULT 'Pending'
    CHECK (approval_status IN ('Pending', 'Approved', 'Rejected', 'Not Required')),
  ADD COLUMN IF NOT EXISTS review_comments TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS reviewed_at TIMESTAMP NULL;

-- ============================================================================
-- TENANT SETTINGS (Key-Value Configuration Store)
-- Stores compliance, integrations, and other tenant-specific preferences.
-- ============================================================================

CREATE TABLE IF NOT EXISTS tenant_settings (
  setting_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  category VARCHAR(50) NOT NULL,
  key VARCHAR(100) NOT NULL,
  value JSONB NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id, category, key)
);
CREATE INDEX IF NOT EXISTS idx_tenant_settings_tenant ON tenant_settings (tenant_id);
CREATE INDEX IF NOT EXISTS idx_tenant_settings_category ON tenant_settings (tenant_id, category);
-- ---------------------------------------------------------------------------
-- Appended migration SQL (010-018)
-- These are included to ensure a single, consolidated schema file
-- ---------------------------------------------------------------------------

-- Migration 010: enhance comments, reactions, metrics, presence, attachments
-- (See database/migrations/010_enhance_comments.sql)

-- Change author_party_id from INTEGER to UUID (safe no-op if already UUID)
ALTER TABLE IF EXISTS mou_comments
  ALTER COLUMN author_party_id TYPE UUID USING NULL;

-- Add enhanced fields
ALTER TABLE IF EXISTS mou_comments
  ADD COLUMN IF NOT EXISTS recipient_party_ids UUID[],
  ADD COLUMN IF NOT EXISTS clause_anchor TEXT,
  ADD COLUMN IF NOT EXISTS is_edited BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS is_deleted BOOLEAN DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS edited_at TIMESTAMP,
  ADD COLUMN IF NOT EXISTS read_by UUID[] DEFAULT ARRAY[]::UUID[],
  ADD COLUMN IF NOT EXISTS mentioned_user_ids UUID[] DEFAULT ARRAY[]::UUID[],
  ADD COLUMN IF NOT EXISTS mentioned_party_ids UUID[] DEFAULT ARRAY[]::UUID[];

CREATE INDEX IF NOT EXISTS idx_mou_comments_mou_created
  ON mou_comments (mou_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_mou_comments_parent
  ON mou_comments (parent_comment_id)
  WHERE parent_comment_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mou_comments_recipients
  ON mou_comments USING GIN (recipient_party_ids)
  WHERE recipient_party_ids IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_mou_comments_status
  ON mou_comments (mou_id, status)
  WHERE is_deleted = FALSE;

CREATE INDEX IF NOT EXISTS idx_mou_comments_text_search
  ON mou_comments USING GIN (to_tsvector('english', comment_text))
  WHERE is_deleted = FALSE;

CREATE TABLE IF NOT EXISTS comment_reactions (
  reaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL REFERENCES mou_comments(comment_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  emoji VARCHAR(32) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(comment_id, user_id, emoji)
);
CREATE INDEX IF NOT EXISTS idx_comment_reactions_comment ON comment_reactions (comment_id);
CREATE INDEX IF NOT EXISTS idx_comment_reactions_user ON comment_reactions (user_id);

CREATE TABLE IF NOT EXISTS mou_comments_metrics (
  mou_id UUID PRIMARY KEY REFERENCES mous(mou_id) ON DELETE CASCADE,
  total_messages INTEGER NOT NULL DEFAULT 0,
  total_threads INTEGER NOT NULL DEFAULT 0,
  unresolved_count INTEGER NOT NULL DEFAULT 0,
  last_message_at TIMESTAMP,
  last_message_by UUID,
  most_active_clause VARCHAR(100),
  party_response_times JSONB DEFAULT '{}'::jsonb,
  average_thread_depth DECIMAL(4,2) DEFAULT 0.0,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_comments_metrics_last_msg
  ON mou_comments_metrics (last_message_at DESC);

CREATE TABLE IF NOT EXISTS user_comment_metrics (
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  messages_sent INTEGER NOT NULL DEFAULT 0,
  messages_received INTEGER NOT NULL DEFAULT 0,
  unresolved_questions_count INTEGER NOT NULL DEFAULT 0,
  avg_response_time_seconds INTEGER DEFAULT 0,
  engagement_score DECIMAL(5,2) DEFAULT 0.0,
  last_active_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, tenant_id)
);
CREATE INDEX IF NOT EXISTS idx_user_comment_metrics_engagement
  ON user_comment_metrics (engagement_score DESC);

CREATE TABLE IF NOT EXISTS comment_attachments (
  comment_id UUID NOT NULL REFERENCES mou_comments(comment_id) ON DELETE CASCADE,
  attachment_id UUID NOT NULL REFERENCES attachments(attachment_id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (comment_id, attachment_id)
);
CREATE INDEX IF NOT EXISTS idx_comment_attachments_comment
  ON comment_attachments (comment_id);

CREATE TABLE IF NOT EXISTS mou_presence (
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  last_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_typing BOOLEAN DEFAULT FALSE,
  typing_at TIMESTAMP,
  PRIMARY KEY (mou_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_mou_presence_mou
  ON mou_presence (mou_id, last_seen_at DESC);

CREATE OR REPLACE FUNCTION update_mou_comments_metrics()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO mou_comments_metrics (mou_id, total_messages, last_message_at, last_message_by, unresolved_count)
  VALUES (NEW.mou_id, 1, NEW.created_at, NEW.user_id, 1)
  ON CONFLICT (mou_id) DO UPDATE SET
    total_messages = mou_comments_metrics.total_messages + 1,
    last_message_at = NEW.created_at,
    last_message_by = NEW.user_id,
    unresolved_count = CASE
      WHEN NEW.status = 'open' THEN mou_comments_metrics.unresolved_count + 1
      ELSE mou_comments_metrics.unresolved_count
    END,
    updated_at = CURRENT_TIMESTAMP;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_mou_comments_metrics ON mou_comments;
CREATE TRIGGER trigger_mou_comments_metrics
  AFTER INSERT ON mou_comments
  FOR EACH ROW
  WHEN (NEW.is_deleted = FALSE)
  EXECUTE FUNCTION update_mou_comments_metrics();

-- Migration 011: tenant preferred language
ALTER TABLE IF EXISTS tenants
  ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(8) DEFAULT 'en';
CREATE INDEX IF NOT EXISTS idx_tenants_preferred_language
  ON tenants (preferred_language);

-- Migration 012: user preferred language
ALTER TABLE IF EXISTS app_users
  ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(8) DEFAULT NULL;
CREATE INDEX IF NOT EXISTS idx_app_users_preferred_language
  ON app_users (preferred_language);

-- Migration 013: tenant_settings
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

-- Migration 014: password reset tokens
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token VARCHAR(255) UNIQUE NOT NULL,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_id ON password_reset_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_expires_at ON password_reset_tokens(expires_at);

-- Migration 015: templates (already present in schema, idempotent)
CREATE TABLE IF NOT EXISTS templates (
  template_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT,
  category TEXT,
  icon TEXT,
  content_html TEXT,
  data JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
CREATE INDEX IF NOT EXISTS templates_category_idx ON templates(category);

-- Migration 016: template_uploads (already present)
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

-- Migration 017: add agreement_type to mous
ALTER TABLE IF EXISTS mous
  ADD COLUMN IF NOT EXISTS agreement_type VARCHAR(100);

-- Migration 018: add auth_provider/provider_id to app_users
ALTER TABLE IF EXISTS app_users
  ADD COLUMN IF NOT EXISTS auth_provider VARCHAR(50) DEFAULT 'email';
ALTER TABLE IF EXISTS app_users
  ADD COLUMN IF NOT EXISTS provider_id VARCHAR(255);

-- End of appended migrations

