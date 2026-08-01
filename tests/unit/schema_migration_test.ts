import { assert } from "https://deno.land/std@0.216.0/assert/mod.ts";

Deno.test("main schema includes editor-template migration objects", async () => {
  const schema = await Deno.readTextFile("database/schema/schema.sql");

  assert(schema.includes("CREATE TABLE IF NOT EXISTS templates"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS template_uploads"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS mou_versions"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS clause_flags"));
  assert(schema.includes("ADD COLUMN IF NOT EXISTS content_html"));
  assert(schema.includes("ADD COLUMN IF NOT EXISTS edit_locked"));
});
