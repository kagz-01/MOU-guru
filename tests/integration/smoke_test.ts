// @ts-nocheck: mock test bypass
import {
  assertEquals,
  assertStringIncludes as _assertStringIncludes,
} from "https://deno.land/std@0.216.0/assert/mod.ts";

// Set environment variables for the smoke test
Deno.env.set("MOCK_DB", "true");
Deno.env.set("ENABLE_CRON", "false");
Deno.env.set("OPENROUTER_API_KEY", "mock-key");

Deno.test({
  name: "Smoke Test: API Health Endpoint",
  async fn() {
    // We import the health handler directly to test it without starting a full server
    const { handler } = await import("../../backend/routes/api/health.ts");

    // Create a mock request
    const req = new Request("http://localhost:8000/api/health");
    const ctx = {} as unknown; // Mock context

    // Call the handler
    const response = await (handler as {
      GET: (req: Request, ctx: unknown) => Promise<Response>;
    }).GET(req, ctx);

    // Verify response
    assertEquals(response.status, 200);
    const data = await response.json();

    // With MOCK_DB=true, the DB check should return "ok"
    assertEquals(data.checks.database.status, "ok");
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "Smoke Test: DB connection wrapper safely handles parameters",
  async fn() {
    const { queryObject } = await import("../../database/connection.ts");

    // Execute a simple query
    const results = await queryObject("SELECT 1 as num WHERE 1 = $1", [1]);

    // With MOCK_DB=true, the wrapper should return an empty array without crashing
    assertEquals(Array.isArray(results), true);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "Smoke Test: Autonomous agents execute safely in mock environment",
  async fn() {
    const { DrafterAgent } = await import(
      "../../backend/engine/agents/drafter.ts"
    );
    const agent = new DrafterAgent();

    // Execute the agent - should complete without throwing using MOCK_DB
    let errorThrown = false;
    try {
      await agent.execute();
    } catch (e) {
      console.error(e);
      errorThrown = true;
    }

    assertEquals(errorThrown, false);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});
