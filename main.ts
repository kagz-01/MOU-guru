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
import {
  ensureRuntimeConfig,
  isProductionEnvironment,
} from "./utils/config.ts";

const log = createLogger("Startup");

function logRuntimeConfigSummary() {
  try {
    const config = ensureRuntimeConfig();
    const { env, warnings } = config;
    log.info("Runtime configuration validated", {
      environment: env.appEnv,
      isProduction: env.isProduction,
      warnings,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log.error("Runtime configuration validation failed", { error: message });
    throw error;
  }
}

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
  } catch (_) {
    const msg = _ instanceof Error ? _.message : String(_);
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

import { start } from "$fresh/server.ts";
import manifest from "./backend/fresh.gen.ts";
import config from "./backend/fresh.config.ts";

import { closePool } from "./database/connection.ts";

let shuttingDown = false;
const shutdownController = new AbortController();
let stopSchedulerRef: (() => void) | undefined;

const shutdown = async () => {
  if (shuttingDown) {
    return;
  }
  shuttingDown = true;

  log.info("Received termination signal. Shutting down gracefully...");
  shutdownController.abort();

  try {
    stopSchedulerRef?.();
  } catch {
    // Scheduler may not have been started.
  }
  try {
    await closePool();
  } catch (_) {
    log.error("Failed to close DB pool during shutdown", _);
  }
};

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  try {
    Deno.addSignalListener(signal, () => {
      void shutdown();
    });
  } catch (error) {
    log.warn("Signal handling unavailable in this runtime", {
      signal,
      error: error instanceof Error ? error.message : String(error),
    });
  }
}

const runtimeConfig = {
  ...config,
  server: {
    ...(config as { server?: Record<string, unknown> }).server,
    signal: shutdownController.signal,
  },
};

const enableCron = Deno.env.get("ENABLE_CRON") === "true";

if (isProductionEnvironment()) {
  logRuntimeConfigSummary();
} else {
  try {
    logRuntimeConfigSummary();
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    log.warn("Continuing despite invalid development configuration", {
      error: message,
    });
  }
}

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
    const scheduler = await import("./automation/cron/scheduler.ts");
    stopSchedulerRef = scheduler.stopScheduler;
    scheduler.startScheduler();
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

await start(manifest, runtimeConfig);
