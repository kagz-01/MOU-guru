-- Migration: Add missing columns to templates table
-- The code references tenant_id, visibility, is_ai_generated, fork_count, source_template_id
-- but these columns were never added to the live database.

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'templates' AND column_name = 'tenant_id'
  ) THEN
    ALTER TABLE templates ADD COLUMN tenant_id UUID;
    RAISE NOTICE 'Added tenant_id column to templates table';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'templates' AND column_name = 'visibility'
  ) THEN
    ALTER TABLE templates ADD COLUMN visibility TEXT NOT NULL DEFAULT 'private';
    RAISE NOTICE 'Added visibility column to templates table';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'templates' AND column_name = 'is_ai_generated'
  ) THEN
    ALTER TABLE templates ADD COLUMN is_ai_generated BOOLEAN NOT NULL DEFAULT false;
    RAISE NOTICE 'Added is_ai_generated column to templates table';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'templates' AND column_name = 'fork_count'
  ) THEN
    ALTER TABLE templates ADD COLUMN fork_count INT NOT NULL DEFAULT 0;
    RAISE NOTICE 'Added fork_count column to templates table';
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'templates' AND column_name = 'source_template_id'
  ) THEN
    ALTER TABLE templates ADD COLUMN source_template_id UUID REFERENCES templates(template_id) ON DELETE SET NULL;
    RAISE NOTICE 'Added source_template_id column to templates table';
  END IF;
END $$;

-- Indexes for the new columns
CREATE INDEX IF NOT EXISTS idx_templates_tenant ON templates (tenant_id);
CREATE INDEX IF NOT EXISTS idx_templates_visibility ON templates (visibility);
