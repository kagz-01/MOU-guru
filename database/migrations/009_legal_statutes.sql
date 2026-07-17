-- Migration: 009_legal_statutes.sql
-- Creates the Legal Knowledge Base for the MOU-Guru Legal Factor (RAG System)

-- The core table holding all statutory law for all jurisdictions
CREATE TABLE IF NOT EXISTS legal_statutes (
  statute_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction    TEXT NOT NULL,                          -- e.g. 'Kenya', 'Uganda', 'General'
  act_title       TEXT NOT NULL,                          -- e.g. 'Constitution of Kenya, 2010'
  part_title      TEXT,                                   -- e.g. 'Chapter 4 — Bill of Rights'
  section_title   TEXT NOT NULL,                          -- e.g. 'Article 31 — Right to Privacy'
  section_number  TEXT,                                   -- e.g. 'Article 31', 'Section 25'
  content         TEXT NOT NULL,                          -- The full text of the clause/section
  keywords        TEXT[],                                 -- e.g. ARRAY['privacy', 'data', 'personal information']
  search_vector   TSVECTOR,                               -- Auto-generated for full-text search
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Index for fast jurisdiction + act lookups
CREATE INDEX IF NOT EXISTS idx_legal_statutes_jurisdiction ON legal_statutes (jurisdiction);
CREATE INDEX IF NOT EXISTS idx_legal_statutes_act ON legal_statutes (jurisdiction, act_title);

-- GIN index for full-text search
CREATE INDEX IF NOT EXISTS idx_legal_statutes_fts ON legal_statutes USING GIN (search_vector);

-- Trigger: auto-update search_vector from content + section_title + keywords
CREATE OR REPLACE FUNCTION update_legal_statute_search_vector()
RETURNS TRIGGER AS $$
BEGIN
  NEW.search_vector := 
    setweight(to_tsvector('english', COALESCE(NEW.act_title, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.section_title, '')), 'A') ||
    setweight(to_tsvector('english', COALESCE(NEW.content, '')), 'B') ||
    setweight(to_tsvector('english', COALESCE(array_to_string(NEW.keywords, ' '), '')), 'A');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER legal_statute_search_vector_update
  BEFORE INSERT OR UPDATE ON legal_statutes
  FOR EACH ROW EXECUTE FUNCTION update_legal_statute_search_vector();

-- Track when statutes were last updated
CREATE TRIGGER update_legal_statutes_updated_at
  BEFORE UPDATE ON legal_statutes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
