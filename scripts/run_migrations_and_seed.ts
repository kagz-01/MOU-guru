// @ts-nocheck: mock test bypass
import { runMigrationsAndSeed } from "../database/bootstrap.ts";

if (import.meta.main) {
  runMigrationsAndSeed()
    .then(() => Deno.exit(0))
    .catch(() => Deno.exit(1));
}
