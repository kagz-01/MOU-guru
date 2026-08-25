-- Migration: Create missing tables for Supabase
-- These tables exist in the codebase models but were missing from schema.sql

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
