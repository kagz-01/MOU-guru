// @ts-nocheck: mock test bypass
import { assertEquals } from "https://deno.land/std@0.216.0/assert/mod.ts";

Deno.env.set("MOCK_DB", "true");
Deno.env.set("ENABLE_CRON", "false");
Deno.env.set("OPENROUTER_API_KEY", "mock-key");

Deno.test({
  name: "Partners route returns a successful response",
  async fn() {
    const { handler } = await import("../../backend/routes/parties.tsx");

    const req = new Request("http://localhost:8000/parties");
    const ctx = {
      state: {
        user: {
          id: "user-1",
          email: "user@example.com",
          name: "Demo User",
          role: "user",
          tenant_id: "tenant-1",
        },
      },
      render: (data: unknown) =>
        new Response(JSON.stringify(data), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    } as unknown;

    const response = await (handler as unknown as {
      GET?: (...args: unknown[]) => unknown;
      POST?: (...args: unknown[]) => unknown;
    }).GET(req, ctx as unknown);
    assertEquals(response.status, 200);

    const payload = await response.json();
    assertEquals(Array.isArray(payload.parties), true);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});
