import {
  assertEquals,
  assertRejects,
} from "https://deno.land/std@0.216.0/assert/mod.ts";
import type { MockHandlerLike } from "../../database/connection.ts";

Deno.test({
  name: "createObligationsBatch inserts all obligations atomically",
  async fn() {
    Deno.env.set("MOCK_DB", "true");
    const mod = await import("../../database/models/obligation.ts");
    const conn = await import("../../database/connection.ts");

    let insertCount = 0;
    conn.setMockConnectionOverride(
      ((query: unknown) => {
        const text = String((query as { text?: string }).text ?? "");
        if (!text.includes("INSERT INTO obligations")) {
          return { rows: [], rowCount: 0 };
        }

        insertCount += 1;
        const args = (query as { args?: unknown[] }).args ?? [];
        const row = {
          obligation_id: `mock-obligation-${insertCount}`,
          mou_id: args[0],
          responsible_party_id: args[1],
          title: args[2],
          description: args[3],
          due_date: args[5],
          status: args[8],
          created_at: new Date(),
          updated_at: new Date(),
        };
        return { rows: [row], rowCount: 1 };
      }) as MockHandlerLike,
    );

    try {
      const sample = [{
        mou_id: "0a5b6d5d-3d66-4196-8ffc-935663d74c4c",
        responsible_party_id: "002d80fb-9688-40ac-a6d4-a9ca4287afed",
        title: "Batch obligation one",
        description: "First batch obligation",
        obligation_type: "delivery",
        due_date: new Date("2026-12-31"),
        due_date_type: "fixed",
        status: "Pending" as const,
        extracted_by_ai: true,
        ai_confidence_score: 0.9,
        reminder_days_before: 7,
      }, {
        mou_id: "0a5b6d5d-3d66-4196-8ffc-935663d74c4c",
        responsible_party_id: "002d80fb-9688-40ac-a6d4-a9ca4287afed",
        title: "Batch obligation two",
        description: "Second batch obligation",
        obligation_type: "payment",
        due_date: new Date("2027-01-01"),
        due_date_type: "fixed",
        status: "Pending" as const,
        extracted_by_ai: true,
        ai_confidence_score: 0.8,
        reminder_days_before: 10,
      }];

      const result = await mod.createObligationsBatch(sample as never);
      assertEquals(result.length, 2);
      assertEquals(result[0].title, "Batch obligation one");
      assertEquals(result[1].title, "Batch obligation two");
      assertEquals(insertCount, 2);
    } finally {
      conn.setMockConnectionOverride(null);
      await conn.closePool().catch(() => {});
    }
  },
});

Deno.test({
  name: "createObligationsBatch rejects on malformed input",
  async fn() {
    Deno.env.set("MOCK_DB", "true");
    const mod = await import("../../database/models/obligation.ts");
    const conn = await import("../../database/connection.ts");

    try {
      await assertRejects(() =>
        mod.createObligationsBatch([{
          mou_id: "bad-uuid",
          responsible_party_id: "bad-uuid",
          title: "bad",
          description: "bad",
          due_date: new Date("invalid"),
          status: "Pending" as const,
          extracted_by_ai: true,
          reminder_days_before: 1,
        } as never])
      );
    } finally {
      conn.setMockConnectionOverride(null);
      await conn.closePool().catch(() => {});
    }
  },
});
