-- Migration: Add MOU Stamps Table for Compliance Tracking
-- Purpose: Store e-stamp registrations, KRA duty metadata, and compliance certifications
-- Date: 2026-07-19

CREATE TABLE IF NOT EXISTS mou_stamps (
  stamp_id VARCHAR(64) PRIMARY KEY,
  mou_id VARCHAR(128) NOT NULL REFERENCES mous(mou_id) ON DELETE CASCADE,
  stamp_reference VARCHAR(256),
  stamp_status VARCHAR(32) DEFAULT 'pending' CHECK (stamp_status IN ('pending', 'registered', 'verified', 'failed')),
  stamp_date TIMESTAMP,
  kra_duty_amount DECIMAL(12, 2),
  kra_reference VARCHAR(256),
  stamp_metadata JSONB DEFAULT '{}',
  compliance_notes TEXT,
  registered_by VARCHAR(128),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Indexes for efficient querying
CREATE INDEX IF NOT EXISTS idx_mou_stamps_mou_id ON mou_stamps(mou_id);
CREATE INDEX IF NOT EXISTS idx_mou_stamps_status ON mou_stamps(stamp_status);
CREATE INDEX IF NOT EXISTS idx_mou_stamps_created_at ON mou_stamps(created_at DESC);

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
