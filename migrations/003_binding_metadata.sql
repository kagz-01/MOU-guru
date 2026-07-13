-- migrations/003_binding_metadata.sql
-- Add binding metadata storage to support dynamic clause enforceability
ALTER TABLE mous 
ADD COLUMN IF NOT EXISTS binding_metadata JSONB DEFAULT '{}'::jsonb;
