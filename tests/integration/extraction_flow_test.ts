// @ts-nocheck: mock test bypass
import {
  assertEquals,
  assertGreater,
} from "https://deno.land/std@0.216.0/assert/mod.ts";

Deno.test({
  name: "Integration: analyze route stores extracted obligations in mock mode",
  async fn() {
    const previousMockDb = Deno.env.get("MOCK_DB");
    const previousEnableCron = Deno.env.get("ENABLE_CRON");
    const previousOpenRouterKey = Deno.env.get("OPENROUTER_API_KEY");
    const previousOllamaUrl = Deno.env.get("OLLAMA_URL");

    Deno.env.set("MOCK_DB", "true");
    Deno.env.set("ENABLE_CRON", "false");
    Deno.env.delete("OPENROUTER_API_KEY");
    Deno.env.delete("OLLAMA_URL");

    const { runMigrationsAndSeed } = await import(
      "../../database/bootstrap.ts"
    );
    await runMigrationsAndSeed();

    const { setMockConnectionOverride } = await import(
      "../../database/connection.ts"
    );
    const insertedRows: unknown[][] = [];

    setMockConnectionOverride(
      ((query: unknown) => {
        const text = String((query as { text?: string }).text ?? "");
        if (
          text.includes("BEGIN") || text.includes("COMMIT") ||
          text.includes("ROLLBACK")
        ) {
          return { rows: [], rowCount: 0 };
        }

        if (text.includes("INSERT INTO obligations")) {
          const args = (query as { args?: unknown[] }).args ?? [];
          insertedRows.push(args);
          return {
            rows: [{
              obligation_id: "mock-obligation-id",
              mou_id: args[0],
              responsible_party_id: args[1],
              title: args[2],
              description: args[3],
              due_date: args[5],
              status: args[8],
              created_at: new Date(),
              updated_at: new Date(),
            }],
            rowCount: 1,
          };
        }

        return { rows: [], rowCount: 0 };
      }) as unknown,
    );

    const { handler } = await import("../../backend/routes/api/mou/analyze.ts");
    const postHandler = handler.POST;
    const req = new Request("http://localhost:8000/api/mou/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        mou_id: "11111111-1111-1111-1111-111111111111",
        party_id: "22222222-2222-2222-2222-222222222222",
        title: "Sample MOU",
        description: "This agreement requires payment and reporting.",
        governing_law: "Kenya",
        ip_terms: "The client must pay USD 1000 within 30 days.",
        renewal_terms: "This agreement renews annually.",
        termination_clause: "Either party may terminate on breach.",
      }),
    });

    try {
      const response = await postHandler!(req, {} as never);
      assertEquals(response.status, 200);
      const payload = await response.json() as {
        success: boolean;
        obligations_extracted: number;
        obligations: Array<{ title: string }>;
      };
      assertEquals(payload.success, true);
      assertGreater(payload.obligations_extracted, 0);
      assertGreater(payload.obligations.length, 0);
      assertGreater(insertedRows.length, 0);
    } finally {
      setMockConnectionOverride(null);
      if (previousMockDb === null) {
        Deno.env.delete("MOCK_DB");
      } else {
        Deno.env.set("MOCK_DB", String(previousMockDb));
      }
      if (previousEnableCron === null) {
        Deno.env.delete("ENABLE_CRON");
      } else {
        Deno.env.set("ENABLE_CRON", String(previousEnableCron));
      }
      if (previousOpenRouterKey === null) {
        Deno.env.delete("OPENROUTER_API_KEY");
      } else {
        Deno.env.set("OPENROUTER_API_KEY", String(previousOpenRouterKey));
      }
      if (previousOllamaUrl === null) {
        Deno.env.delete("OLLAMA_URL");
      } else {
        Deno.env.set("OLLAMA_URL", String(previousOllamaUrl));
      }
    }
  },
});
