/// <reference no-default-lib="true" />
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
/// <reference lib="dom.asynciterable" />
/// <reference lib="deno.ns" />

import { load } from "$std/dotenv/mod.ts";
await load({ export: true, allowEmptyValues: true });

import { validateLLMConfig } from "./backend/engine/llm.ts";

/**
 * Verify critical DB tables exist before enabling autonomous agents.
 * This prevents noisy startup crashes when migrations haven't been run.
 */
async function checkDBReadiness(): Promise<boolean> {
  try {
    const { queryObject } = await import("./database/connection.ts");
    // Probe for the three tables agents depend on
    await queryObject("SELECT 1 FROM tenants LIMIT 1");
    await queryObject("SELECT 1 FROM mous LIMIT 1");
    await queryObject("SELECT 1 FROM legal_statutes LIMIT 1");
    return true;
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    console.warn(
      `[Startup] DB readiness check failed: ${msg}\n` +
        `  → Run migrations and seed scripts before enabling ENABLE_CRON=true.`,
    );
    return false;
  }
}

const enableCron = Deno.env.get("ENABLE_CRON") === "true";

if (enableCron) {
  console.log(
    "🔍 [Startup] Running pre-flight checks before enabling agents...",
  );

  const llmStatus = validateLLMConfig();
  if (!llmStatus.ok) {
    console.warn(`⚠️  [Startup] LLM: ${llmStatus.message}`);
  } else {
    console.log(`✅ [Startup] LLM: ${llmStatus.message}`);
  }

  const dbReady = await checkDBReadiness();
  if (dbReady) {
    console.log(
      "✅ [Startup] DB readiness check passed. Starting scheduler...",
    );
    await import("./automation/cron/scheduler.ts");
  } else {
    console.warn(
      "⚠️  [Startup] Skipping scheduler — DB not ready. " +
        "Apply migrations and run seeds, then restart with ENABLE_CRON=true.",
    );
  }
} else {
  console.log(
    "⚠️  Scheduler disabled. Set ENABLE_CRON=true to enable background agents.",
  );
}

import { start } from "$fresh/server.ts";
import manifest from "./backend/fresh.gen.ts";
import config from "./backend/fresh.config.ts";

import { closePool } from "./database/connection.ts";

const shutdown = async () => {
  console.log(
    "\n🛑 [Main] Received termination signal. Shutting down gracefully...",
  );
  await closePool();
  Deno.exit(0);
};

Deno.addSignalListener("SIGINT", shutdown);
Deno.addSignalListener("SIGTERM", shutdown);

await start(manifest, config);
