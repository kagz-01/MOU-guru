import {
  assertEquals,
  assertStringIncludes,
} from "https://deno.land/std@0.216.0/assert/mod.ts";
import type { MockHandlerLike } from "../../database/connection.ts";

Deno.test({
  name: "saveMOUReport writes report file with tenant summary",
  async fn() {
    Deno.env.set("MOCK_DB", "true");

    const reportsMod = await import("../../utils/reports.ts");
    const connMod = await import("../../database/connection.ts");

    const tempDir = await Deno.makeTempDir({ prefix: "mou-report-test-" });

    connMod.setMockConnectionOverride(
      ((query: unknown, ..._args: unknown[]) => {
        const text = String((query as { text?: string }).text ?? query)
          .toLowerCase();

        if (text.includes("from mous")) {
          return {
            rows: [{
              mou_id: "mou-1",
              reference_no: "REF-001",
              title: "Test MOU",
              description: "A sample memorandum of understanding.",
              start_date: new Date("2026-01-01"),
              end_date: new Date("2026-12-31"),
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
              is_finalized: true,
            }],
          };
        }

        if (text.includes("from tenant_mou_stats")) {
          return {
            rows: [{
              tenant_id: "tenant-1",
              total_mous: 1,
              active_mous: 1,
              expired_mous: 0,
              expiring_soon: 0,
              draft_mous: 0,
              pending_signatures: 0,
              pending_approvals: 0,
              pending_reminders: 0,
              overdue_obligations: 0,
              finalization_rate: 100,
            }],
          };
        }

        return { rows: [] };
      }) as MockHandlerLike,
    );

    try {
      const { fullpath } = await reportsMod.saveMOUReport({
        format: "md",
        tenantId: "tenant-1",
        path: tempDir,
      });

      const stat = await Deno.stat(fullpath);
      assertEquals(stat.isFile, true);

      const content = await Deno.readTextFile(fullpath);
      assertStringIncludes(content, "Tenant Summary");
      assertStringIncludes(content, "Test MOU");
      assertStringIncludes(content, "finalization_rate");
      assertStringIncludes(content, "pending_reminders");
    } finally {
      connMod.setMockConnectionOverride(null);
      await connMod.closePool().catch(() => {});
      await Deno.remove(tempDir, { recursive: true });
    }
  },
});
