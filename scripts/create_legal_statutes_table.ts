// @ts-nocheck: mock test bypass
import { execute } from "../database/connection.ts";

const sql = `
-- Ensure update_updated_at_column helper exists
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at := NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create legal_statutes table if missing
CREATE TABLE IF NOT EXISTS legal_statutes (
  statute_id      UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  jurisdiction    TEXT NOT NULL,
  act_title       TEXT NOT NULL,
  part_title      TEXT,
  section_title   TEXT NOT NULL,
  section_number  TEXT,
  content         TEXT NOT NULL,
  keywords        TEXT[],
  search_vector   TSVECTOR,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_legal_statutes_jurisdiction ON legal_statutes (jurisdiction);
CREATE INDEX IF NOT EXISTS idx_legal_statutes_act ON legal_statutes (jurisdiction, act_title);
CREATE INDEX IF NOT EXISTS idx_legal_statutes_fts ON legal_statutes USING GIN (search_vector);

-- Search vector update function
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

DO $do$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'legal_statute_search_vector_update'
  ) THEN
    CREATE TRIGGER legal_statute_search_vector_update
      BEFORE INSERT OR UPDATE ON legal_statutes
      FOR EACH ROW EXECUTE FUNCTION update_legal_statute_search_vector();
  END IF;
END
$do$;

DO $do$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_trigger WHERE tgname = 'update_legal_statutes_updated_at'
  ) THEN
    CREATE TRIGGER update_legal_statutes_updated_at
      BEFORE UPDATE ON legal_statutes
      FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
  END IF;
END
$do$;
`;

(async () => {
  try {
    await execute(sql);
    console.log("✅ legal_statutes table and triggers ensured");
  } catch (e) {
    console.error("❌ Failed to ensure legal_statutes table:", e);
    Deno.exit(1);
  }
})();
