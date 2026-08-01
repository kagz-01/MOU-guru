// @ts-nocheck: integration test with mock DB and JWT helpers
import { assertEquals } from "https://deno.land/std@0.216.0/assert/mod.ts";
import { setMockConnectionOverride } from "../../database/connection.ts";
import { createJWT } from "../../utils/auth.ts";
import { handler } from "../../backend/routes/api/mou/create.ts";

Deno.env.set("MOCK_DB", "true");
Deno.env.set("JWT_SECRET", "test-jwt-secret");
Deno.env.set("ENABLE_CRON", "false");

Deno.test({
  name: "Create MOU API persists phase-1 metadata and returns success",
  async fn() {
    let lastInsertedMouArgs: unknown[] | null = null;
    setMockConnectionOverride((query: unknown, ...args: unknown[]) => {
      const sqlText = typeof query === "object" && query !== null
        ? (query as Record<string, unknown>).text as string
        : String(query);
      const queryArgs = typeof query === "object" && query !== null &&
          Array.isArray((query as Record<string, unknown>).args)
        ? (query as Record<string, unknown>).args as unknown[]
        : args;

      if (sqlText.includes("INSERT INTO mous")) {
        lastInsertedMouArgs = queryArgs;
        return {
          rows: [
            {
              mou_id: "mou-123",
              reference_no: queryArgs[0],
              title: queryArgs[1],
              description: queryArgs[2],
              start_date: new Date(queryArgs[3] as string),
              end_date: new Date(queryArgs[4] as string),
              status: queryArgs[5],
              governing_law: queryArgs[6],
              agreement_type: queryArgs[7],
              business_objective: queryArgs[8],
              party_names: queryArgs[9],
              confidentiality_level: queryArgs[10],
              ip_terms: queryArgs[11],
              renewal_terms: queryArgs[12],
              termination_clause: queryArgs[13],
              tenant_id: queryArgs[14],
              owning_department_id: queryArgs[15],
              created_by: queryArgs[16],
              content_html: queryArgs[17],
              source_template_id: queryArgs[18],
              binding_metadata: queryArgs[19],
              created_at: new Date(),
              updated_at: new Date(),
              is_finalized: false,
            },
          ],
        };
      }

      if (sqlText.includes("SELECT party_id FROM parties")) {
        return { rows: [] };
      }

      if (sqlText.includes("INSERT INTO parties")) {
        return { rows: [{ party_id: 100 }] };
      }

      if (sqlText.includes("INSERT INTO mou_parties")) {
        return { rows: [] };
      }

      if (sqlText.includes("INSERT INTO audit_logs")) {
        return { rows: [] };
      }

      return { rows: [] };
    });

    const token = await createJWT({
      user_id: "test-user",
      email: "user@example.com",
      full_name: "Test User",
      role: "admin",
      tenant_id: "tenant-1",
      is_active: true,
      created_at: new Date(),
      updated_at: new Date(),
    } as unknown);

    const payload = {
      reference_no: "MOU-2025-001",
      title: "Strategic Partnership Pilot",
      description: "A pilot agreement for technology collaboration.",
      start_date: "2025-01-01",
      end_date: "2026-01-01",
      agreement_type: "Joint Development",
      business_objective: "Launch a new fintech service",
      party_names: ["Acme Ltd", "Bright Labs"],
      governing_law: "Kenya",
      confidentiality_level: "confidential",
      ip_terms: "Ownership will be jointly managed.",
      renewal_terms: "Renewal subject to mutual consent.",
      termination_clause: "Either party may terminate with 60 days notice.",
      auto_extract_obligations: false,
    };

    const req = new Request("http://localhost:8000/api/mou/create", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        cookie: `auth_token=${token}`,
      },
      body: JSON.stringify(payload),
    });

    const response = await handler.POST?.(req, {} as never);
    assertEquals(response?.status, 201);
    const body = response ? await response.json() : null;
    assertEquals(body?.mou_id, "mou-123");
    assertEquals(body?.reference_no, "MOU-2025-001");
    assertEquals(body?.message, "MOU created successfully");
    assertEquals(lastInsertedMouArgs?.[7], "Joint Development");
    assertEquals(lastInsertedMouArgs?.[8], "Launch a new fintech service");
    assertEquals(Array.isArray(lastInsertedMouArgs?.[9]), true);
    assertEquals((lastInsertedMouArgs?.[9] as string[])[0], "Acme Ltd");
    assertEquals((lastInsertedMouArgs?.[9] as string[])[1], "Bright Labs");

    setMockConnectionOverride(null);
  },
  sanitizeResources: false,
  sanitizeOps: false,
});
