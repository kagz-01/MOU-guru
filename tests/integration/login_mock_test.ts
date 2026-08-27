// @ts-nocheck: mock test bypass
import { assertEquals } from "https://deno.land/std@0.216.0/assert/mod.ts";

Deno.env.set("MOCK_DB", "true");
Deno.env.set("ENABLE_CRON", "false");
Deno.env.set("OPENROUTER_API_KEY", "mock-key");

Deno.test({
  name: "Login route authenticates the mock demo user",
  async fn() {
    const { handler } = await import("../../backend/routes/login.tsx");

    const req = new Request("http://localhost:8000/login", {
      method: "POST",
      body: new URLSearchParams({
        email: "admin@example.com",
        password: "password123",
      }),
    });

    const ctx = {
      render: (data: unknown) =>
        new Response(JSON.stringify(data), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    } as unknown;

    const response = await (handler as unknown as {
      GET?: (...args: unknown[]) => unknown;
      POST?: (...args: unknown[]) => unknown;
    }).POST(req, ctx as unknown);
    assertEquals(response.status, 303);
    assertEquals(response.headers.get("location"), "/dashboard");
    assertEquals(
      response.headers.get("set-cookie")?.includes("auth_token="),
      true,
    );
  },
  sanitizeResources: false,
  sanitizeOps: false,
});
