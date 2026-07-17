/// <reference no-default-lib="true" />
/// <reference lib="dom" />
/// <reference lib="dom.iterable" />
/// <reference lib="dom.asynciterable" />
/// <reference lib="deno.ns" />

import { load } from "$std/dotenv/mod.ts";

Deno.env.set("LOG_LEVEL", Deno.env.get("LOG_LEVEL") || "info");
await load({ export: true, allowEmptyValues: true });

import { validateLLMConfig } from "./backend/engine/llm.ts";
import { createLogger } from "./utils/logger.ts";

const log = createLogger("Startup");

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
    log.warn(
      "DB readiness check failed",
      {
        error: msg,
        hint:
          "Run migrations and seed scripts before enabling ENABLE_CRON=true.",
      },
    );
    return false;
  }
}

const enableCron = Deno.env.get("ENABLE_CRON") === "true";

if (enableCron) {
  log.info("Running pre-flight checks before enabling agents...");

  const llmStatus = validateLLMConfig();
  if (!llmStatus.ok) {
    log.warn("LLM configuration is incomplete", { message: llmStatus.message });
  } else {
    log.info("LLM configuration validated", { message: llmStatus.message });
  }

  const dbReady = await checkDBReadiness();
  if (dbReady) {
    log.info("DB readiness check passed. Starting scheduler...");
    await import("./automation/cron/scheduler.ts");
  } else {
    log.warn("Skipping scheduler because DB is not ready", {
      hint:
        "Apply migrations and run seeds, then restart with ENABLE_CRON=true.",
    });
  }
} else {
  log.info(
    "Scheduler disabled. Set ENABLE_CRON=true to enable background agents.",
  );
}

import { start } from "$fresh/server.ts";
import manifest from "./backend/fresh.gen.ts";
import config from "./backend/fresh.config.ts";

import { closePool } from "./database/connection.ts";

let shuttingDown = false;

const shutdown = async () => {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;

  log.info("Received termination signal. Shutting down gracefully...");
  try {
    const { stopScheduler } = await import("./automation/cron/scheduler.ts");
    stopScheduler();
  } catch {
    // Scheduler is only loaded when cron is enabled and DB is ready.
  }
  try {
    await closePool();
  } catch (error) {
    log.error("Failed to close DB pool during shutdown", error);
  }
  Deno.exit(0);
};

Deno.addSignalListener("SIGINT", shutdown);
Deno.addSignalListener("SIGTERM", shutdown);

await start(manifest, config);
