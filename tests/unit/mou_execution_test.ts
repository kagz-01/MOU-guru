import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { buildExecutionPartyOptions } from "../../backend/islands/MOUExecution.tsx";

Deno.test("buildExecutionPartyOptions normalizes attached parties", () => {
  const parties = [
    { party_id: 1, name: "Acme Corp", role: "Party A" },
    { party_id: 2, name: "Globex", role: "Party B" },
  ];

  const options = buildExecutionPartyOptions(parties);

  assertEquals(options.length, 2);
  assertEquals(options[0].name, "Acme Corp");
  assertEquals(options[0].role, "Party A");
});

Deno.test("buildExecutionPartyOptions falls back to a default signatory", () => {
  const options = buildExecutionPartyOptions([]);

  assertEquals(options.length, 1);
  assertEquals(options[0].name, "Counterparty Representative");
  assertEquals(options[0].role, "Participant");
});
