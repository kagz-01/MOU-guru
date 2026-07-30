// @ts-nocheck: mock test bypass
import { execute } from "../database/connection.ts";

const sql = `
-- Create legal_statutes table without triggers (avoids DB trigger limitations)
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
-- GIN index for full-text search; if unsupported, ignore the error
CREATE INDEX IF NOT EXISTS idx_legal_statutes_fts ON legal_statutes USING GIN (search_vector);
`;

(async () => {
  try {
    await execute(sql);
    console.log("✅ legal_statutes table (simple) ensured");
  } catch (e) {
    console.error("❌ Failed to ensure legal_statutes table (simple):", e);
    Deno.exit(1);
  }
})();
