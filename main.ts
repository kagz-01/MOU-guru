/// <reference no-default-lib="true" />
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
/// <reference lib="dom.asynciterable" />
/// <reference lib="deno.ns" />

import { load } from "$std/dotenv/mod.ts";
await load({ export: true, allowEmptyValues: true });

// Start Autonomous Scheduler
import "./automation/cron/scheduler.ts";

import { start } from "$fresh/server.ts";
import manifest from "./backend/fresh.gen.ts";
import config from "./backend/fresh.config.ts";

await start(manifest, config);

