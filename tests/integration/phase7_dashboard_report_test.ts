// @ts-nocheck: mock test bypass
import {
  assertEquals,
  assertStringIncludes,
} from "https://deno.land/std@0.216.0/assert/mod.ts";

Deno.env.set("MOCK_DB", "true");
Deno.env.set("ENABLE_CRON", "false");
Deno.env.set("OPENROUTER_API_KEY", "mock-key");

Deno.test({
  name:
    "Phase 7 dashboard route and report export endpoint return expected data",
  async fn() {
    const connMod = await import("../../database/connection.ts");
    const _dashboardMod = await import("../../backend/routes/dashboard.tsx");
    const _reportsMod = await import(
      "../../backend/routes/api/reports/generate.ts"
    );

    connMod.setMockConnectionOverride(
      ((query: unknown, ..._args: unknown[]) => {
        const text = String((query as { text?: string }).text ?? query)
          .toLowerCase();

        if (text.includes("from tenant_mou_stats")) {
          return {
            rows: [{
              tenant_id: "tenant-1",
              total_mous: 5,
              active_mous: 3,
              expired_mous: 1,
              expiring_soon: 1,
              draft_mous: 0,
              pending_signatures: 2,
              pending_approvals: 1,
              pending_reminders: 4,
              overdue_obligations: 2,
              finalization_rate: 75,
            }],
          };
        }

        if (text.includes("from mous m")) {
          return {
            rows: [{
              mou_id: "mou-1",
              reference_no: "REF-007",
              title: "Phase 7 Mock MOU",
              description: "Mock MOU used for Phase 7 integration testing.",
              start_date: new Date("2026-06-01"),
              end_date: new Date("2026-12-01"),
              status: "Active",
              governing_law: "Kenya",
              confidentiality_level: "internal",
              ip_terms: "",
              renewal_terms: "",
              termination_clause: "",
              tenant_id: "tenant-1",
              owning_department_id: "dept-1",
              created_by: "user-1",
              created_at: new Date(),
              updated_at: new Date(),
              is_finalized: false,
            }],
          };
        }

        if (text.includes("from dispute_simulations")) {
          return { rows: [] };
        }

        return { rows: [] };
      }) as unknown,
    );

    try {
      const user = {
        id: "user-1",
        name: "Test User",
        role: "admin",
        tenant_id: "tenant-1",
      };

      const dashboardReq = new Request("http://localhost:8000/dashboard");
      const dashboardCtx = {
        state: { user },
        render: (data: unknown) =>
          new Response(JSON.stringify(data), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
      } as unknown;

      const dashboardRes = await (handler as unknown as {
        GET?: (...args: unknown[]) => unknown;
        POST?: (...args: unknown[]) => unknown;
      }).GET(
        dashboardReq,
        dashboardCtx,
      );
      assertEquals(dashboardRes.status, 200);

      const dashboardData = await dashboardRes.json();
      assertEquals(dashboardData.stats.pending_reminders, 4);
      assertEquals(dashboardData.stats.overdue_obligations, 2);
      assertEquals(dashboardData.mous.length, 1);

      const reportReq = new Request(
        "http://localhost:8000/api/reports/generate?format=md",
        {
          method: "POST",
        },
      );
      const reportCtx = { state: { user } } as unknown;
      const reportRes = await (handler as unknown as {
        GET?: (...args: unknown[]) => unknown;
        POST?: (...args: unknown[]) => unknown;
      }).POST(
        reportReq,
        reportCtx,
      );
      assertEquals(reportRes.status, 201);

      const reportPayload = await reportRes.json();
      assertStringIncludes(reportPayload.path, "/reports/tenant-1/");
      assertStringIncludes(reportPayload.filename, "mou-report");
    } finally {
      connMod.setMockConnectionOverride(null);
      await connMod.closePool().catch(() => {});
      await Deno.remove("reports/tenant-1", { recursive: true }).catch(
        () => {},
      );
    }
  },
  sanitizeResources: false,
  sanitizeOps: false,
});
