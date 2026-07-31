-- Migration: 012_add_user_preferred_language.sql
-- Adds preferred_language column to app_users for per-user language preference

ALTER TABLE app_users
  ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(8) DEFAULT NULL;

CREATE INDEX IF NOT EXISTS idx_app_users_preferred_language
  ON app_users (preferred_language);
