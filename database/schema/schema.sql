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
  ADD CONSTRAINT fk_app_users_department
    FOREIGN KEY (department_id) REFERENCES departments(department_id) ON DELETE SET NULL;

ALTER TABLE IF EXISTS departments
  ADD CONSTRAINT fk_departments_manager
    FOREIGN KEY (manager_id) REFERENCES app_users(user_id) ON DELETE SET NULL;

-- ============================================================================
-- MOU & AGREEMENT CORE TABLES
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
  is_finalized BOOLEAN DEFAULT false,
  finalized_at TIMESTAMP,
  binding_metadata JSONB,
  pqc_hash TEXT,
  blockchain_tx_hash TEXT,
  signed_state JSONB,
  version_no INTEGER DEFAULT 1,
  stamp_status VARCHAR(50),
  stamp_reference VARCHAR(255),
  stamp_requirements TEXT,
  jurisdiction VARCHAR(100),
  compliance_notes TEXT,
  content_html TEXT,
  source_template_id UUID,
  edit_locked BOOLEAN DEFAULT false
);
CREATE INDEX IF NOT EXISTS idx_mous_tenant_id ON mous (tenant_id);
CREATE INDEX IF NOT EXISTS idx_mous_status ON mous (status);
CREATE INDEX IF NOT EXISTS idx_mous_owning_department_id ON mous (owning_department_id);
CREATE INDEX IF NOT EXISTS idx_mous_created_by ON mous (created_by);
CREATE INDEX IF NOT EXISTS idx_mous_is_finalized ON mous (is_finalized);
CREATE INDEX IF NOT EXISTS idx_mous_reference_no ON mous (reference_no);

-- ============================================================================
-- PARTIES & ORGANIZATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS parties (
  party_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  address TEXT,
  type VARCHAR(50),
  tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_parties_tenant_id ON parties (tenant_id);

-- ============================================================================
-- MOU-PARTY JUNCTION TABLE
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_parties (
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
  role VARCHAR(50),
  approval_role VARCHAR(50) DEFAULT 'Participant',
  approval_status VARCHAR(50) DEFAULT 'Pending',
  signed_at TIMESTAMP,
  verification_status VARCHAR(50) DEFAULT 'unverified',
  verification_updated_at TIMESTAMP,
  review_comments TEXT,
  reviewed_at TIMESTAMP,
  PRIMARY KEY (mou_id, party_id)
);
CREATE INDEX IF NOT EXISTS idx_mou_parties_mou_id ON mou_parties (mou_id);
CREATE INDEX IF NOT EXISTS idx_mou_parties_party_id ON mou_parties (party_id);

-- ============================================================================
-- COMMENTS & COMMUNICATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_comments (
  comment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  parent_comment_id UUID REFERENCES mou_comments(comment_id) ON DELETE SET NULL,
  comment_text TEXT NOT NULL,
  status VARCHAR(50) DEFAULT 'open',
  is_deleted BOOLEAN DEFAULT FALSE,
  is_edited BOOLEAN DEFAULT FALSE,
  edited_at TIMESTAMP,
  clause_anchor TEXT,
  mentioned_user_ids UUID[] DEFAULT ARRAY[]::UUID[],
  mentioned_party_ids UUID[] DEFAULT ARRAY[]::UUID[],
  recipient_party_ids UUID[] DEFAULT ARRAY[]::UUID[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_comments_mou_created ON mou_comments (mou_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mou_comments_parent ON mou_comments (parent_comment_id) WHERE parent_comment_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_mou_comments_recipients ON mou_comments USING GIN (recipient_party_ids) WHERE recipient_party_ids IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_mou_comments_status ON mou_comments (mou_id, status) WHERE is_deleted = FALSE;
CREATE INDEX IF NOT EXISTS idx_mou_comments_text_search ON mou_comments USING GIN (to_tsvector('english', comment_text)) WHERE is_deleted = FALSE;

-- Comment reactions (emoji reactions)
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

-- Mou comments metrics (aggregate stats per MOU)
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
CREATE INDEX IF NOT EXISTS idx_mou_comments_metrics_last_msg ON mou_comments_metrics (last_message_at DESC);

-- User comment metrics (per-user engagement)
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
CREATE INDEX IF NOT EXISTS idx_user_comment_metrics_engagement ON user_comment_metrics (engagement_score DESC);

-- Comment attachments
CREATE TABLE IF NOT EXISTS comment_attachments (
  comment_id UUID NOT NULL REFERENCES mou_comments(comment_id) ON DELETE CASCADE,
  attachment_id UUID NOT NULL REFERENCES attachments(attachment_id) ON DELETE CASCADE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (comment_id, attachment_id)
);
CREATE INDEX IF NOT EXISTS idx_comment_attachments_comment ON comment_attachments (comment_id);

-- Mou presence tracking (who's currently viewing the MOU)
CREATE TABLE IF NOT EXISTS mou_presence (
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  last_seen_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  is_typing BOOLEAN DEFAULT FALSE,
  typing_at TIMESTAMP,
  PRIMARY KEY (mou_id, user_id)
);
CREATE INDEX IF NOT EXISTS idx_mou_presence_mou ON mou_presence (mou_id, last_seen_at DESC);

-- ============================================================================
-- OBLIGATIONS & REMINDERS
-- ============================================================================

CREATE TABLE IF NOT EXISTS obligations (
  obligation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  responsible_party_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  obligation_type VARCHAR(50),
  due_date TIMESTAMP NOT NULL,
  due_date_type VARCHAR(20) CHECK (due_date_type IN ('fixed', 'relative', 'recurring')),
  recurring_pattern VARCHAR(20) CHECK (recurring_pattern IN ('monthly', 'quarterly', 'annually')),
  status VARCHAR(20) NOT NULL CHECK (status IN ('Pending', 'In Progress', 'Completed', 'Overdue', 'Waived')),
  completion_date TIMESTAMP,
  completion_notes TEXT,
  extracted_by_ai BOOLEAN DEFAULT false,
  ai_confidence_score DECIMAL(3,2) CHECK (ai_confidence_score >= 0 AND ai_confidence_score <= 1),
  reminder_days_before INT DEFAULT 7,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_obligations_mou_id ON obligations (mou_id);
CREATE INDEX IF NOT EXISTS idx_obligations_responsible_party_id ON obligations (responsible_party_id);
CREATE INDEX IF NOT EXISTS idx_obligations_status ON obligations (status);
CREATE INDEX IF NOT EXISTS idx_obligations_due_date ON obligations (due_date);

CREATE TABLE IF NOT EXISTS reminders (
  reminder_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  obligation_id UUID NOT NULL REFERENCES obligations(obligation_id) ON DELETE CASCADE,
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  recipient_contact_id UUID,
  reminder_type VARCHAR(30) NOT NULL CHECK (reminder_type IN ('email', 'slack', 'sms', 'in_app', 'google_calendar')),
  scheduled_for TIMESTAMP NOT NULL,
  sent_at TIMESTAMP,
  read_at TIMESTAMP,
  message_template TEXT,
  message_body TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'Scheduled' CHECK (status IN ('Scheduled', 'Sent', 'Failed', 'Cancelled')),
  retry_count INT NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_reminders_obligation_id ON reminders (obligation_id);
CREATE INDEX IF NOT EXISTS idx_reminders_mou_id ON reminders (mou_id);
CREATE INDEX IF NOT EXISTS idx_reminders_status_scheduled ON reminders (status, scheduled_for) WHERE status = 'Scheduled';

-- ============================================================================
-- MOU VERSIONS & CLAUSE FLAGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_versions (
  version_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  content_html TEXT,
  version_label VARCHAR(255),
  saved_by UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_versions_mou_id ON mou_versions (mou_id);
CREATE INDEX IF NOT EXISTS idx_mou_versions_created_at ON mou_versions (mou_id, created_at DESC);

CREATE TABLE IF NOT EXISTS clause_flags (
  flag_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  flagged_by UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  clause_ref VARCHAR(255),
  clause_snippet TEXT,
  reason TEXT,
  status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'withdrawn')),
  ai_suggestion TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_clause_flags_mou_id ON clause_flags (mou_id);
CREATE INDEX IF NOT EXISTS idx_clause_flags_status ON clause_flags (status);

-- ============================================================================
-- AMENDMENTS & DISPUTES
-- ============================================================================

CREATE TABLE IF NOT EXISTS amendments (
  amendment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  amendment_no INT NOT NULL,
  title TEXT,
  description TEXT,
  effective_date DATE,
  proposed_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE RESTRICT,
  status VARCHAR(50) NOT NULL DEFAULT 'Proposed' CHECK (status IN ('Proposed', 'Accepted', 'Rejected', 'Approved')),
  changes_json JSONB,
  reviewed_by UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP,
  review_comments TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_amendments_mou_id ON amendments (mou_id);
CREATE INDEX IF NOT EXISTS idx_amendments_status ON amendments (mou_id, status);

CREATE TABLE IF NOT EXISTS dispute_simulations (
  simulation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  created_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE RESTRICT,
  scenario_title VARCHAR(500) NOT NULL,
  scenario_description TEXT NOT NULL,
  breach_party_id UUID REFERENCES parties(party_id) ON DELETE SET NULL,
  breach_scenario TEXT,
  ai_analysis TEXT,
  legal_risk_level VARCHAR(20) CHECK (legal_risk_level IN ('low', 'medium', 'high', 'critical')),
  recommended_remedies TEXT,
  estimated_impact_text TEXT,
  estimated_impact_financial NUMERIC(14,2),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_dispute_simulations_mou_id ON dispute_simulations (mou_id);

-- ============================================================================
-- AUDIT & NOTIFICATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS audit_logs (
  audit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID REFERENCES mous(mou_id) ON DELETE SET NULL,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE RESTRICT,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(100),
  entity_id UUID,
  old_values JSONB,
  new_values JSONB,
  ip_address VARCHAR(45),
  user_agent TEXT,
  payload_hash VARCHAR(64),
  previous_hash VARCHAR(64),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_audit_logs_mou_id ON audit_logs (mou_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs (action);

CREATE TABLE IF NOT EXISTS notifications (
  notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL CHECK (type IN ('mou_invite', 'mou_signed', 'mou_finalized', 'mou_amended', 'info', 'warning', 'critical')),
  title VARCHAR(500) NOT NULL,
  body TEXT NOT NULL,
  entity_type VARCHAR(100),
  entity_id UUID,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications (user_id, is_read) WHERE is_read = false;

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES app_users(user_id) ON DELETE CASCADE,
  email_enabled BOOLEAN NOT NULL DEFAULT true,
  sms_enabled BOOLEAN NOT NULL DEFAULT true,
  whatsapp_enabled BOOLEAN NOT NULL DEFAULT false,
  whatsapp_number VARCHAR(20),
  in_app_enabled BOOLEAN NOT NULL DEFAULT true,
  quiet_hours_start VARCHAR(5) NOT NULL DEFAULT '22:00',
  quiet_hours_end VARCHAR(5) NOT NULL DEFAULT '07:00',
  timezone VARCHAR(50) NOT NULL DEFAULT 'Africa/Nairobi',
  reminder_days_before INT NOT NULL DEFAULT 14,
  calendar_sync BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- CONTACTS & PARTNER DIRECTORY
-- ============================================================================

CREATE TABLE IF NOT EXISTS contacts (
  contact_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
  user_id UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  fullname VARCHAR(255) NOT NULL,
  title VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(50),
  is_primary BOOLEAN NOT NULL DEFAULT false
);
CREATE INDEX IF NOT EXISTS idx_contacts_party_id ON contacts (party_id);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts (LOWER(email));

-- ============================================================================
-- E-STAMPS & PAYMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_stamps (
  stamp_id VARCHAR(50) PRIMARY KEY,
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  stamp_reference VARCHAR(255),
  stamp_status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (stamp_status IN ('pending', 'registered', 'verified', 'failed')),
  stamp_date TIMESTAMP,
  kra_duty_amount NUMERIC(12,2),
  kra_reference VARCHAR(255),
  stamp_metadata JSONB DEFAULT '{}'::jsonb,
  compliance_notes TEXT,
  registered_by UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_stamps_mou_id ON mou_stamps (mou_id, created_at DESC);

CREATE TABLE IF NOT EXISTS mou_payments (
  payment_id VARCHAR(50) PRIMARY KEY,
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  party_id INT NOT NULL,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  checkout_request_id VARCHAR(255) NOT NULL,
  mpesa_receipt_number VARCHAR(100),
  status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'Completed', 'Failed', 'Cancelled')),
  payment_type VARCHAR(50) NOT NULL DEFAULT 'pay_per_document' CHECK (payment_type IN ('pay_per_document', 'premium_feature', 'rush_processing')),
  metadata JSONB DEFAULT '{}'::jsonb,
  result_desc TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_payments_mou_id ON mou_payments (mou_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mou_payments_checkout ON mou_payments (checkout_request_id);

-- ============================================================================
-- MILESTONES & INVITES
-- ============================================================================

CREATE TABLE IF NOT EXISTS milestones (
  milestone_id SERIAL PRIMARY KEY,
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  due_date TIMESTAMP NOT NULL,
  responsible_party_id UUID,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending' CHECK (status IN ('Pending', 'In Progress', 'Done', 'Missed')),
  notes TEXT
);
CREATE INDEX IF NOT EXISTS idx_milestones_mou_id ON milestones (mou_id, due_date ASC);

CREATE TABLE IF NOT EXISTS mou_invites (
  invite_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  party_id INT NOT NULL,
  channel VARCHAR(20) NOT NULL CHECK (channel IN ('whatsapp', 'sms', 'email', 'in_app', 'copy_link')),
  recipient VARCHAR(255) NOT NULL,
  link TEXT NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed', 'accepted')),
  delivery_id VARCHAR(255),
  wa_message_id VARCHAR(255),
  delivery_status VARCHAR(20) CHECK (delivery_status IN ('sent', 'delivered', 'read', 'failed')),
  message TEXT,
  invited_user_id UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_invites_mou_id ON mou_invites (mou_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mou_invites_token ON mou_invites (token);

-- ============================================================================
-- VERIFICATION & ATTACHMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS verification_records (
  verification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  party_id INT NOT NULL,
  provider VARCHAR(100),
  method VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'verified', 'failed', 'expired')),
  attempts INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_verification_records_mou_party ON verification_records (mou_id, party_id);

CREATE TABLE IF NOT EXISTS attachments (
  attachment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  category VARCHAR(20) NOT NULL CHECK (category IN ('Draft', 'Signed', 'Annex', 'Amendment', 'Other')),
  file_name VARCHAR(500) NOT NULL,
  storage_url TEXT NOT NULL,
  version INT NOT NULL DEFAULT 1,
  uploaded_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE RESTRICT,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_attachments_mou_id ON attachments (mou_id, category, version DESC);

-- ============================================================================
-- TEMPLATES
-- ============================================================================

CREATE TABLE IF NOT EXISTS templates (
  template_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  description TEXT,
  category TEXT,
  icon TEXT,
  content_html TEXT,
  data JSONB,
  visibility VARCHAR(20) DEFAULT 'private' CHECK (visibility IN ('private', 'workspace', 'public')),
  is_ai_generated BOOLEAN DEFAULT false,
  fork_count INT DEFAULT 0,
  source_template_id UUID REFERENCES templates(template_id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);
CREATE INDEX IF NOT EXISTS templates_category_idx ON templates(category);
CREATE INDEX IF NOT EXISTS idx_templates_tenant_id ON templates (tenant_id);
CREATE INDEX IF NOT EXISTS idx_templates_owner_id ON templates (owner_id);
CREATE INDEX IF NOT EXISTS idx_templates_visibility ON templates (visibility);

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

-- ============================================================================
-- TENANT SETTINGS (key-value store per tenant)
-- ============================================================================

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

-- ============================================================================
-- PASSWORD RESET TOKENS
-- ============================================================================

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

-- ============================================================================
-- HELPER FUNCTIONS & TRIGGERS
-- ============================================================================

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

-- ============================================================================
-- SEED DATA
-- ============================================================================

-- Default tenants for new deployments
INSERT INTO tenants (tenant_id, name, domain, subscription_tier, billing_model, is_active)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Ministry of Education Kenya', 'moe.go.ke', 'enterprise', 'free', true),
  ('22222222-2222-2222-2222-222222222222', 'TechHub Kenya', 'techhub.co.ke', 'pro', 'free', true)
ON CONFLICT (tenant_id) DO NOTHING;

-- Default departments
INSERT INTO departments (tenant_id, name, description)
VALUES
  ('11111111-1111-1111-1111-111111111111', 'Higher Education Directorate', 'Handles university and tertiary affairs'),
  ('22222222-2222-2222-2222-222222222222', 'Partnerships', 'Manages B2B and government connections')
ON CONFLICT (tenant_id, name) DO NOTHING;
