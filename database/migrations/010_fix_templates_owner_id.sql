-- Migration: Add missing owner_id column to templates table
-- The schema defines owner_id but it was never added to the live database

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'templates' AND column_name = 'owner_id'
  ) THEN
    ALTER TABLE templates ADD COLUMN owner_id UUID REFERENCES app_users(user_id) ON DELETE SET NULL;
    RAISE NOTICE 'Added owner_id column to templates table';
  ELSE
    RAISE NOTICE 'owner_id column already exists in templates table';
  END IF;
END $$;

-- Also ensure the index exists
CREATE INDEX IF NOT EXISTS idx_templates_owner ON templates (owner_id);
