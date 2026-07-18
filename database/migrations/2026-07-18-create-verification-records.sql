-- database/migrations/2026-07-18-create-verification-records.sql
-- Adds verification_records table to persist identity verifications
CREATE TABLE IF NOT EXISTS verification_records (
  verification_id TEXT PRIMARY KEY,
  mou_id TEXT NOT NULL,
  party_id INTEGER NOT NULL,
  provider TEXT,
  method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  attempts INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now()
);

ALTER TABLE IF EXISTS mou_parties
  ADD COLUMN IF NOT EXISTS verification_status TEXT DEFAULT 'unverified';
