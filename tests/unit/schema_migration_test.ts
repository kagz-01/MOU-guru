import { assert } from "https://deno.land/std@0.216.0/assert/mod.ts";

Deno.test("main schema includes editor-template migration objects", async () => {
  const schema = await Deno.readTextFile("database/schema/schema.sql");

  assert(schema.includes("CREATE TABLE IF NOT EXISTS templates"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS template_uploads"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS mou_versions"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS clause_flags"));
  assert(schema.includes("content_html TEXT"), "mous table must have content_html column");
  assert(schema.includes("edit_locked BOOLEAN"), "mous table must have edit_locked column");
  assert(schema.includes("CREATE TABLE IF NOT EXISTS reminders"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS audit_logs"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS contacts"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS mou_stamps"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS mou_payments"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS mou_invites"));
  assert(schema.includes("CREATE TABLE IF NOT EXISTS verification_records"));
});
