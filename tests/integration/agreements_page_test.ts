// @ts-nocheck: mock test bypass
import {
  assertEquals,
  assertStringIncludes,
} from "https://deno.land/std@0.216.0/assert/mod.ts";
import { setMockConnectionOverride } from "../../database/connection.ts";

Deno.env.set("MOCK_DB", "true");
Deno.env.set("ENABLE_CRON", "false");
Deno.env.set("OPENROUTER_API_KEY", "mock-key");

Deno.test({
  name: "Agreements route renders the agreements directory page",
  async fn() {
    const { handler } = await import("../../backend/routes/mou/index.tsx");

    const req = new Request("http://localhost:8000/mou");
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
    assertEquals(Array.isArray(payload.mous), true);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});

Deno.test({
  name: "MOU detail route orders partner MOUs by a selected expression",
  async fn() {
    const capturedQueries: string[] = [];
    setMockConnectionOverride((query: unknown) => {
      const sql = typeof query === "string"
        ? query
        : (query as { text?: string } | undefined)?.text ?? "";
      capturedQueries.push(sql);

      if (sql.includes("FROM mous WHERE mou_id = $1") || sql.includes("FROM mous m\n     LEFT JOIN mou_parties")) {
        return {
          rows: [{
            mou_id: "demo-mou",
            reference_no: "REF-100",
            title: "Demo MOU",
            description: "Demo agreement",
            start_date: new Date("2024-01-01T00:00:00.000Z"),
            end_date: new Date("2026-01-01T00:00:00.000Z"),
            status: "Active",
            governing_law: "Kenyan Law",
            confidentiality_level: "confidential",
            ip_terms: "Standard",
            renewal_terms: "Annual",
            termination_clause: "Standard",
            tenant_id: "tenant-1",
            owning_department_id: "dept-1",
            created_by: "user-1",
            created_at: new Date("2024-01-01T00:00:00.000Z"),
            updated_at: new Date("2024-01-01T00:00:00.000Z"),
            is_finalized: true,
            finalized_at: new Date("2024-01-02T00:00:00.000Z"),
            party_names: JSON.stringify(["Alpha", "Beta"]),
          }],
        };
      }

      return { rows: [] };
    });

    try {
      const { handler } = await import("../../backend/routes/mou/[id].tsx");
      const req = new Request("http://localhost:8000/mou/demo-mou");
      const ctx = {
        params: { id: "demo-mou" },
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
      }).GET(req, ctx as unknown);
      assertEquals(response.status, 200);

      const partnerMouQuery = capturedQueries.find((sql) =>
        sql.includes("array_agg(DISTINCT p.name)")
      );
      assertStringIncludes(
        partnerMouQuery ?? "",
        "ORDER BY m.start_date::text DESC",
      );
      assertStringIncludes(partnerMouQuery ?? "", "SELECT m.mou_id");
    } finally {
      setMockConnectionOverride(null);
    }
  },
  sanitizeResources: false,
  sanitizeOps: false,
});
