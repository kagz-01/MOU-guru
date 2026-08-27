// @ts-nocheck: mock test bypass
import { assertEquals } from "https://deno.land/std@0.216.0/assert/mod.ts";

Deno.env.set("MOCK_DB", "true");
Deno.env.set("ENABLE_CRON", "false");
Deno.env.set("OPENROUTER_API_KEY", "mock-key");

Deno.test("deployment smoke: health endpoint exposes runtime metadata", async () => {
  const { handler } = await import("../../backend/routes/api/health.ts");
  const req = new Request("http://localhost:8000/api/health");
  const response = await (handler as {
    GET: (req: Request, ctx: unknown) => Promise<Response>;
  }).GET(req, {});

  assertEquals(response.status, 200);
  const data = await response.json();
  assertEquals(typeof data.runtime?.app_env, "string");
  assertEquals(typeof data.runtime?.config_valid, "boolean");
  assertEquals(Array.isArray(data.runtime?.warnings), true);
});
