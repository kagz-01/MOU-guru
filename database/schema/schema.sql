-- MOU-Guru Database Schema (PostgreSQL / Supabase)
-- Single source of truth — all 44 table definitions
-- Run this on a fresh Supabase SQL Editor to bootstrap the entire DB.
-- ============================================================================

-- ============================================================================
-- 1. TENANTS (Root B2B Entity)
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
  registration_number VARCHAR(100),
  tax_id VARCHAR(100),
  contact_person_name VARCHAR(255),
  physical_address TEXT,
  company_size VARCHAR(50),
  description TEXT,
  logo_url TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_tenants_domain ON tenants (domain);
CREATE INDEX IF NOT EXISTS idx_tenants_is_active ON tenants (is_active);
CREATE INDEX IF NOT EXISTS idx_tenants_billing_model ON tenants (billing_model);

-- ============================================================================
-- 2. WALLET & BILLING
-- ============================================================================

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

CREATE TABLE IF NOT EXISTS billing_transactions (
  transaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  checkout_request_id VARCHAR(255) NOT NULL,
  merchant_request_id VARCHAR(255),
  phone_number VARCHAR(20) NOT NULL,
  amount INT NOT NULL,
  target_tier VARCHAR(50) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 3. USERS & AUTHENTICATION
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
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_app_users_email ON app_users (email);
CREATE INDEX IF NOT EXISTS idx_app_users_tenant_id ON app_users (tenant_id);
CREATE INDEX IF NOT EXISTS idx_app_users_is_active ON app_users (is_active);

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

CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  token VARCHAR(255) NOT NULL,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  expires_at TIMESTAMP NOT NULL,
  used BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS user_sessions (
  session_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  token VARCHAR(500) UNIQUE NOT NULL,
  ip_address VARCHAR(45),
  user_agent TEXT,
  expires_at TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 4. DEPARTMENTS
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

-- ============================================================================
-- 5. MOUS (Core Entity)
-- ============================================================================

CREATE TABLE IF NOT EXISTS mous (
  mou_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reference_no VARCHAR(100) UNIQUE NOT NULL,
  title VARCHAR(500) NOT NULL,
  description TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  status VARCHAR(50) NOT NULL DEFAULT 'Draft'
    CHECK (status IN ('Draft', 'Pending Approval', 'Active', 'Expired', 'Terminated', 'Renewed')),
  governing_law VARCHAR(100),
  agreement_type VARCHAR(100),
  business_objective TEXT,
  party_names JSONB DEFAULT '[]',
  confidentiality_level VARCHAR(50) DEFAULT 'confidential'
    CHECK (confidentiality_level IN ('public', 'internal', 'confidential', 'secret')),
  ip_terms TEXT,
  renewal_terms TEXT,
  termination_clause TEXT,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  owning_department_id UUID REFERENCES departments(department_id) ON DELETE SET NULL,
  created_by UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  content_html TEXT,
  source_template_id UUID,
  binding_metadata JSONB DEFAULT '{}',
  pqc_hash TEXT,
  blockchain_tx_hash TEXT,
  signed_state JSONB DEFAULT '{}',
  version_no INTEGER DEFAULT 1,
  is_finalized BOOLEAN DEFAULT false,
  finalized_at TIMESTAMP,
  edit_locked BOOLEAN DEFAULT false,
  stamp_status VARCHAR(50),
  stamp_reference VARCHAR(255),
  jurisdiction VARCHAR(100),
  compliance_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mous_tenant_id ON mous (tenant_id);
CREATE INDEX IF NOT EXISTS idx_mous_status ON mous (status);
CREATE INDEX IF NOT EXISTS idx_mous_created_by ON mous (created_by);
CREATE INDEX IF NOT EXISTS idx_mous_reference_no ON mous (reference_no);
CREATE INDEX IF NOT EXISTS idx_mous_dates ON mous (start_date, end_date);

-- ============================================================================
-- 6. PARTIES & MOU-PARTY LINKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS parties (
  party_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  address TEXT,
  type VARCHAR(50) CHECK (type IN ('institution', 'company', 'individual')),
  tenant_id UUID
);

CREATE TABLE IF NOT EXISTS mou_parties (
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
  role VARCHAR(50),
  party_role VARCHAR(50),
  approval_role VARCHAR(50) DEFAULT 'Participant',
  approval_status VARCHAR(50) DEFAULT 'Pending'
    CHECK (approval_status IN ('Pending', 'Approved', 'Rejected', 'Not Required')),
  signed_at TIMESTAMP,
  review_comments TEXT,
  reviewed_at TIMESTAMP,
  verification_status VARCHAR(50) DEFAULT 'unverified',
  verification_provider VARCHAR(100),
  verification_updated_at TIMESTAMP,
  PRIMARY KEY (mou_id, party_id)
);
CREATE INDEX IF NOT EXISTS idx_mou_parties_mou ON mou_parties (mou_id);
CREATE INDEX IF NOT EXISTS idx_mou_parties_party ON mou_parties (party_id);

-- ============================================================================
-- 7. CONTACTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS contacts (
  contact_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  party_id UUID NOT NULL REFERENCES parties(party_id) ON DELETE CASCADE,
  user_id UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  fullname VARCHAR(255) NOT NULL,
  title VARCHAR(255),
  email VARCHAR(255),
  phone VARCHAR(50),
  is_primary BOOLEAN DEFAULT false
);
CREATE INDEX IF NOT EXISTS idx_contacts_party_id ON contacts (party_id);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts (LOWER(email));

-- ============================================================================
-- 8. TEMPLATES
-- ============================================================================

CREATE TABLE IF NOT EXISTS templates (
  template_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  category VARCHAR(100) DEFAULT 'General',
  icon VARCHAR(10),
  content_html TEXT,
  data JSONB DEFAULT '{}',
  visibility VARCHAR(50) DEFAULT 'private'
    CHECK (visibility IN ('private', 'public', 'workspace')),
  is_ai_generated BOOLEAN DEFAULT false,
  fork_count INT DEFAULT 0,
  source_template_id UUID REFERENCES templates(template_id) ON DELETE SET NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_templates_tenant ON templates (tenant_id);
CREATE INDEX IF NOT EXISTS idx_templates_owner ON templates (owner_id);

CREATE TABLE IF NOT EXISTS template_uploads (
  upload_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  tenant_id UUID REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  file_name TEXT NOT NULL,
  storage_url TEXT NOT NULL,
  mime_type TEXT,
  file_size BIGINT NOT NULL,
  parsed_text TEXT,
  normalized_json JSONB,
  ai_used BOOLEAN DEFAULT false,
  ai_error TEXT,
  source_template_id UUID REFERENCES templates(template_id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_template_uploads_owner ON template_uploads (owner_id);

-- ============================================================================
-- 9. OBLIGATIONS & REMINDERS
-- ============================================================================

CREATE TABLE IF NOT EXISTS obligations (
  obligation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  responsible_party_id UUID NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  obligation_type VARCHAR(50)
    CHECK (obligation_type IN ('payment', 'delivery', 'reporting', 'compliance', 'milestone', 'other')),
  due_date DATE NOT NULL,
  due_date_type VARCHAR(20) DEFAULT 'fixed'
    CHECK (due_date_type IN ('fixed', 'relative', 'recurring')),
  recurring_pattern VARCHAR(20) CHECK (recurring_pattern IN ('monthly', 'quarterly', 'annually')),
  status VARCHAR(50) NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'In Progress', 'Completed', 'Overdue', 'Waived')),
  completion_date TIMESTAMP,
  completion_notes TEXT,
  extracted_by_ai BOOLEAN DEFAULT false,
  ai_confidence_score DECIMAL(3,2),
  reminder_days_before INT DEFAULT 7,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_obligations_mou ON obligations (mou_id);
CREATE INDEX IF NOT EXISTS idx_obligations_status ON obligations (status);
CREATE INDEX IF NOT EXISTS idx_obligations_due ON obligations (due_date);

CREATE TABLE IF NOT EXISTS reminders (
  reminder_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  obligation_id UUID NOT NULL REFERENCES obligations(obligation_id) ON DELETE CASCADE,
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  recipient_contact_id UUID,
  reminder_type VARCHAR(30) NOT NULL
    CHECK (reminder_type IN ('email', 'slack', 'sms', 'in_app', 'google_calendar')),
  scheduled_for TIMESTAMP NOT NULL,
  sent_at TIMESTAMP,
  read_at TIMESTAMP,
  message_template TEXT,
  message_body TEXT,
  status VARCHAR(20) NOT NULL DEFAULT 'Scheduled'
    CHECK (status IN ('Scheduled', 'Sent', 'Failed', 'Cancelled')),
  retry_count INT NOT NULL DEFAULT 0,
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_reminders_obligation ON reminders (obligation_id);
CREATE INDEX IF NOT EXISTS idx_reminders_mou ON reminders (mou_id);
CREATE INDEX IF NOT EXISTS idx_reminders_status_scheduled ON reminders (status, scheduled_for);

-- ============================================================================
-- 10. AMENDMENTS & MILESTONES
-- ============================================================================

CREATE TABLE IF NOT EXISTS amendments (
  amendment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  amendment_no INT NOT NULL,
  title TEXT,
  description TEXT,
  effective_date DATE,
  proposed_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE RESTRICT,
  status VARCHAR(50) NOT NULL DEFAULT 'Proposed'
    CHECK (status IN ('Proposed', 'Accepted', 'Rejected', 'Approved')),
  changes_json JSONB DEFAULT '{}',
  reviewed_by UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  reviewed_at TIMESTAMP,
  review_comments TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(mou_id, amendment_no)
);
CREATE INDEX IF NOT EXISTS idx_amendments_mou ON amendments (mou_id);
CREATE INDEX IF NOT EXISTS idx_amendments_status ON amendments (mou_id, status);

CREATE TABLE IF NOT EXISTS milestones (
  milestone_id SERIAL PRIMARY KEY,
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  due_date TIMESTAMP NOT NULL,
  responsible_party_id UUID,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'In Progress', 'Done', 'Missed')),
  notes TEXT
);
CREATE INDEX IF NOT EXISTS idx_milestones_mou ON milestones (mou_id, due_date ASC);

-- ============================================================================
-- 11. NOTIFICATIONS & PREFERENCES
-- ============================================================================

CREATE TABLE IF NOT EXISTS notifications (
  notification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  type VARCHAR(30) NOT NULL
    CHECK (type IN ('mou_invite', 'mou_signed', 'mou_finalized', 'mou_amended', 'info', 'warning', 'critical')),
  title VARCHAR(500) NOT NULL,
  body TEXT NOT NULL,
  entity_type VARCHAR(100),
  entity_id UUID,
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread ON notifications (user_id) WHERE is_read = false;

CREATE TABLE IF NOT EXISTS notification_preferences (
  user_id UUID PRIMARY KEY REFERENCES app_users(user_id) ON DELETE CASCADE,
  email_enabled BOOLEAN DEFAULT true,
  sms_enabled BOOLEAN DEFAULT true,
  whatsapp_enabled BOOLEAN DEFAULT false,
  whatsapp_number VARCHAR(20),
  in_app_enabled BOOLEAN DEFAULT true,
  quiet_hours_start VARCHAR(5) DEFAULT '22:00',
  quiet_hours_end VARCHAR(5) DEFAULT '07:00',
  timezone VARCHAR(50) DEFAULT 'Africa/Nairobi',
  reminder_days_before INT DEFAULT 14,
  calendar_sync BOOLEAN DEFAULT false,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 12. MOU COMMENTS & COLLABORATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_comments (
  comment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  author_party_id UUID REFERENCES parties(party_id) ON DELETE SET NULL,
  parent_comment_id UUID REFERENCES mou_comments(comment_id) ON DELETE SET NULL,
  recipient_party_ids UUID[],
  clause_reference VARCHAR(100),
  clause_anchor TEXT,
  comment_text TEXT,
  status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'dismissed')),
  is_edited BOOLEAN DEFAULT false,
  is_deleted BOOLEAN DEFAULT false,
  edited_at TIMESTAMP,
  read_by UUID[],
  mentioned_user_ids UUID[],
  mentioned_party_ids UUID[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_comments_mou ON mou_comments (mou_id);
CREATE INDEX IF NOT EXISTS idx_mou_comments_mou_created ON mou_comments (mou_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mou_comments_parent ON mou_comments (parent_comment_id);
CREATE INDEX IF NOT EXISTS idx_mou_comments_status ON mou_comments (status);

CREATE TABLE IF NOT EXISTS comment_reactions (
  reaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  comment_id UUID NOT NULL REFERENCES mou_comments(comment_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  emoji VARCHAR(10) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(comment_id, user_id, emoji)
);

CREATE TABLE IF NOT EXISTS comment_attachments (
  comment_id UUID NOT NULL REFERENCES mou_comments(comment_id) ON DELETE CASCADE,
  attachment_id UUID NOT NULL,
  PRIMARY KEY (comment_id, attachment_id)
);

CREATE TABLE IF NOT EXISTS mou_comments_metrics (
  mou_id UUID PRIMARY KEY REFERENCES mous(mou_id) ON DELETE CASCADE,
  total_messages INT DEFAULT 0,
  total_threads INT DEFAULT 0,
  unresolved_count INT DEFAULT 0,
  last_message_at TIMESTAMP,
  last_message_by UUID REFERENCES app_users(user_id),
  most_active_clause VARCHAR(100),
  party_response_times JSONB DEFAULT '{}',
  average_thread_depth DECIMAL(3,1),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 13. MOU VERSIONS, FLAGS, ATTACHMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_versions (
  version_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  content_html TEXT NOT NULL,
  version_label VARCHAR(255),
  saved_by UUID REFERENCES app_users(user_id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_versions_mou ON mou_versions (mou_id, created_at DESC);

CREATE TABLE IF NOT EXISTS clause_flags (
  flag_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  flagged_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  clause_ref VARCHAR(100),
  clause_snippet TEXT,
  reason TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'withdrawn')),
  ai_suggestion TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_clause_flags_mou ON clause_flags (mou_id);
CREATE INDEX IF NOT EXISTS idx_clause_flags_status ON clause_flags (status);

CREATE TABLE IF NOT EXISTS attachments (
  attachment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  category VARCHAR(20) NOT NULL
    CHECK (category IN ('Draft', 'Signed', 'Annex', 'Amendment', 'Other')),
  file_name VARCHAR(500) NOT NULL,
  storage_url TEXT NOT NULL,
  version INT DEFAULT 1,
  uploaded_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE RESTRICT,
  uploaded_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_attachments_mou ON attachments (mou_id, category, version DESC);

-- ============================================================================
-- 14. SIGNATORIES
-- ============================================================================

CREATE TABLE IF NOT EXISTS signatories (
  signatory_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  contact_id UUID NOT NULL REFERENCES contacts(contact_id) ON DELETE CASCADE,
  signature_order INT NOT NULL,
  status VARCHAR(20) DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Signed', 'Rejected', 'Declined')),
  signed_at TIMESTAMP,
  signature_hash VARCHAR(255),
  signature_image_url VARCHAR(500),
  rejection_reason TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_signatories_mou ON signatories (mou_id);

-- ============================================================================
-- 15. MOU INVITES & VERIFICATION
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_invites (
  invite_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  party_id INT NOT NULL,
  channel VARCHAR(20) NOT NULL
    CHECK (channel IN ('whatsapp', 'sms', 'email', 'in_app', 'copy_link')),
  recipient VARCHAR(255) NOT NULL,
  link TEXT NOT NULL,
  token VARCHAR(255) UNIQUE NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'sent', 'failed', 'accepted')),
  delivery_id VARCHAR(255),
  wa_message_id VARCHAR(255),
  delivery_status VARCHAR(20) CHECK (delivery_status IN ('sent', 'delivered', 'read', 'failed')),
  message TEXT,
  invited_user_id UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  expires_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_invites_mou ON mou_invites (mou_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mou_invites_token ON mou_invites (token);

CREATE TABLE IF NOT EXISTS verification_records (
  verification_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  party_id INT NOT NULL,
  provider VARCHAR(100),
  method VARCHAR(50) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'verified', 'failed', 'expired')),
  attempts INT DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_verification_records_mou_party ON verification_records (mou_id, party_id);

-- ============================================================================
-- 16. DISPUTE SIMULATIONS
-- ============================================================================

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
CREATE INDEX IF NOT EXISTS idx_dispute_simulations_mou ON dispute_simulations (mou_id);

-- ============================================================================
-- 17. MOU STAMPS & PAYMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS mou_stamps (
  stamp_id VARCHAR(50) PRIMARY KEY,
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  stamp_reference VARCHAR(255),
  stamp_status VARCHAR(20) NOT NULL DEFAULT 'pending'
    CHECK (stamp_status IN ('pending', 'registered', 'verified', 'failed')),
  stamp_date TIMESTAMP,
  kra_duty_amount NUMERIC(12,2),
  kra_reference VARCHAR(255),
  stamp_metadata JSONB DEFAULT '{}',
  compliance_notes TEXT,
  registered_by UUID REFERENCES app_users(user_id) ON DELETE SET NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_stamps_mou ON mou_stamps (mou_id, created_at DESC);

CREATE TABLE IF NOT EXISTS mou_payments (
  payment_id VARCHAR(50) PRIMARY KEY,
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  party_id INT NOT NULL,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  amount NUMERIC(12,2) NOT NULL,
  phone_number VARCHAR(20) NOT NULL,
  checkout_request_id VARCHAR(255) NOT NULL,
  mpesa_receipt_number VARCHAR(100),
  status VARCHAR(20) NOT NULL DEFAULT 'Pending'
    CHECK (status IN ('Pending', 'Completed', 'Failed', 'Cancelled')),
  payment_type VARCHAR(50) DEFAULT 'pay_per_document'
    CHECK (payment_type IN ('pay_per_document', 'premium_feature', 'rush_processing')),
  metadata JSONB DEFAULT '{}',
  result_desc TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_mou_payments_mou ON mou_payments (mou_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_mou_payments_checkout ON mou_payments (checkout_request_id);

-- ============================================================================
-- 18. AUDIT LOGS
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
CREATE INDEX IF NOT EXISTS idx_audit_logs_mou ON audit_logs (mou_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user ON audit_logs (user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs (action);

-- ============================================================================
-- 19. AI & ANALYTICS
-- ============================================================================

CREATE TABLE IF NOT EXISTS ai_feedback_logs (
  log_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID REFERENCES mous(mou_id) ON DELETE SET NULL,
  prompt_used TEXT NOT NULL,
  generated_text TEXT NOT NULL,
  final_text TEXT,
  similarity_score DECIMAL(3,2),
  accepted BOOLEAN,
  model_used VARCHAR(100) NOT NULL,
  status VARCHAR(20) CHECK (status IN ('success', 'fallback', 'error')),
  response_time_ms INT,
  cost_estimate NUMERIC(10,6),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
CREATE INDEX IF NOT EXISTS idx_ai_feedback_logs_mou ON ai_feedback_logs (mou_id);

CREATE TABLE IF NOT EXISTS clause_embeddings (
  embedding_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_category VARCHAR(100) NOT NULL,
  clause_text TEXT NOT NULL,
  vector_embedding FLOAT8[],
  approval_score DECIMAL(3,2)
);

CREATE TABLE IF NOT EXISTS experience_states (
  mou_id UUID PRIMARY KEY REFERENCES mous(mou_id) ON DELETE CASCADE,
  profile_json JSONB NOT NULL DEFAULT '{}',
  last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS mou_analytics (
  analytics_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  mou_id UUID UNIQUE NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  total_obligations INT DEFAULT 0,
  completed_obligations INT DEFAULT 0,
  overdue_obligations INT DEFAULT 0,
  completion_percentage DECIMAL(5,2) DEFAULT 0,
  avg_signatory_response_time_hours INT,
  total_amendments INT DEFAULT 0,
  last_activity_date TIMESTAMP,
  calculated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 20. TENANT & SYSTEM SETTINGS
-- ============================================================================

CREATE TABLE IF NOT EXISTS tenant_settings (
  setting_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  category VARCHAR(100) NOT NULL,
  key VARCHAR(100) NOT NULL,
  value JSONB NOT NULL DEFAULT '{}',
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  UNIQUE(tenant_id, category, key)
);

CREATE TABLE IF NOT EXISTS system_settings (
  setting_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  setting_key VARCHAR(100) UNIQUE NOT NULL,
  setting_value TEXT,
  description VARCHAR(500),
  setting_type VARCHAR(20) CHECK (setting_type IN ('string', 'boolean', 'integer', 'json')),
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- ============================================================================
-- 21. USER COMMENT & PRESENCE METRICS
-- ============================================================================

CREATE TABLE IF NOT EXISTS user_comment_metrics (
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
  messages_sent INT DEFAULT 0,
  messages_received INT DEFAULT 0,
  unresolved_questions_count INT DEFAULT 0,
  avg_response_time_seconds INT,
  engagement_score DECIMAL(3,2),
  last_active_at TIMESTAMP,
  PRIMARY KEY (user_id, tenant_id)
);

CREATE TABLE IF NOT EXISTS mou_presence (
  mou_id UUID NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES app_users(user_id) ON DELETE CASCADE,
  last_seen_at TIMESTAMP,
  is_typing BOOLEAN DEFAULT false,
  typing_at TIMESTAMP,
  PRIMARY KEY (mou_id, user_id)
);

-- ============================================================================
-- 22. LEGAL STATUTES (RAG Knowledge Base)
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
