-- migration: add verification_status column to mou_parties
ALTER TABLE mou_parties
  ADD COLUMN verification_status VARCHAR(32) DEFAULT 'unverified',
  ADD COLUMN verification_provider VARCHAR(64) DEFAULT NULL,
  ADD COLUMN verification_updated_at TIMESTAMP NULL;
