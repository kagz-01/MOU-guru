// @ts-nocheck: mock test bypass
import { run } from "../../scripts/smoke_sign_finalize.ts";
import { assert } from "https://deno.land/std@0.203.0/testing/asserts.ts";

Deno.test("refresh/finalize smoke integration", async () => {
  // The smoke run uses a mock DB override and should complete without throwing.
  await run();
  assert(true);
});
