/// <reference no-default-lib="true" />
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
/// <reference lib="dom.asynciterable" />
/// <reference lib="deno.ns" />

import { load } from "$std/dotenv/mod.ts";
await load({ export: true, allowEmptyValues: true });

const enableCron = Deno.env.get("ENABLE_CRON") === "true";
if (enableCron) {
  console.log("🚀 Enabling autonomous scheduler...");
  await import("./automation/cron/scheduler.ts");
} else {
  console.log(
    "⚠️ Cron scheduler disabled. Set ENABLE_CRON=true to enable background reminder processing.",
  );
}

import { start } from "$fresh/server.ts";
import manifest from "./backend/fresh.gen.ts";
import config from "./backend/fresh.config.ts";

await start(manifest, config);
