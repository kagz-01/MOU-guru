import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.216.0/assert/mod.ts";
import {
  type MockHandlerLike,
  setMockConnectionOverride,
} from "../../database/connection.ts";
import { createParty } from "../../database/models/party.ts";
import {
  getAccessibleMOUById,
  getAccessibleMOUsForTenant,
} from "../../database/models/mou.ts";

Deno.test({
  name: "createParty persists tenant membership for shared MOUs",
  async fn() {
    let capturedSql = "";
    let capturedArgs: unknown[] = [];

    setMockConnectionOverride(
      ((query: unknown, ...args: unknown[]) => {
        if (typeof query === "object" && query !== null && "text" in query) {
          capturedSql = String(query.text);
          capturedArgs = (query as { args?: unknown[] }).args ?? [];
        } else {
          capturedSql = String(query);
          capturedArgs = args;
        }

        if (capturedSql.includes("SELECT party_id")) {
          return { rows: [] };
        }

        if (capturedSql.includes("INSERT INTO parties")) {
          return { rows: [{ party_id: 42 }] };
        }

        return { rows: [] };
      }) as MockHandlerLike,
    );

    const partyId = await createParty({
      name: "Shared Labs",
      address: null,
      type: "organization",
      tenant_id: "tenant-123",
    });

    assertEquals(partyId, 42);
    assert(capturedSql.includes("tenant_id"));
    const argList = Array.isArray(capturedArgs[0])
      ? capturedArgs[0]
      : capturedArgs;
    assertEquals(argList.includes("tenant-123"), true);
  },
});

Deno.test({
  name: "getAccessibleMOUsForTenant includes participant-linked agreements",
  async fn() {
    let capturedSql = "";
    setMockConnectionOverride(
      ((query: unknown) => {
        if (typeof query === "object" && query !== null && "text" in query) {
          capturedSql = String((query as { text: string }).text);
        } else {
          capturedSql = String(query);
        }
        if (capturedSql.includes("LEFT JOIN mou_parties")) {
          return {
            rows: [{
              mou_id: "mou-1",
              title: "Joint Collaboration",
              tenant_id: "tenant-456",
            }],
          };
        }
        return { rows: [] };
      }) as MockHandlerLike,
    );

    const mous = await getAccessibleMOUsForTenant("tenant-123");

    assert(capturedSql.includes("LEFT JOIN mou_parties"));
    assertEquals(mous.length, 1);
    assertEquals(mous[0]?.title, "Joint Collaboration");
  },
});

Deno.test({
  name:
    "getAccessibleMOUById returns a shared agreement for participant tenants",
  async fn() {
    setMockConnectionOverride(
      ((query: unknown) => {
        const sql =
          typeof query === "object" && query !== null && "text" in query
            ? String((query as { text: string }).text)
            : String(query);
        if (sql.includes("SELECT DISTINCT m.*")) {
          return {
            rows: [{
              mou_id: "mou-2",
              title: "Participant View",
              tenant_id: "tenant-owner",
            }],
          };
        }
        return { rows: [] };
      }) as MockHandlerLike,
    );

    const mou = await getAccessibleMOUById("mou-2", "tenant-123");
    assertEquals(mou?.title, "Participant View");
  },
});
