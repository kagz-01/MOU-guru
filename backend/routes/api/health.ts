// backend/routes/api/health.ts
// System health check endpoint — verifies DB connectivity, table presence, and LLM config.

import { Handlers } from "$fresh/server.ts";
import { validateLLMConfig } from "../../engine/llm.ts";
import { hasOpenRouterKey } from "../../engine/openrouter.ts";
import { validateRuntimeConfig } from "../../../utils/config.ts";

type HealthStatus = "ok" | "degraded" | "down";

interface HealthCheck {
  status: HealthStatus;
  latency_ms?: number;
  message?: string;
}

interface HealthReport {
  status: HealthStatus;
  timestamp: string;
  version: string;
  runtime: {
    app_env: string;
    production: boolean;
    config_valid: boolean;
    warnings: string[];
  };
  checks: {
    database: HealthCheck;
    legal_knowledge_base: HealthCheck;
    llm: HealthCheck & { model?: string };
  };
}

async function checkDatabase(): Promise<HealthCheck> {
  const start = Date.now();
  try {
    const { queryObject } = await import("../../../database/connection.ts");
    await queryObject("SELECT 1");
    return { status: "ok", latency_ms: Date.now() - start };
  } catch (e) {
    return {
      status: "down",
      latency_ms: Date.now() - start,
      message: e instanceof Error ? e.message : "DB unreachable",
    };
  }
}

async function checkLegalKB(): Promise<HealthCheck> {
  const start = Date.now();
  try {
    const { queryObject } = await import("../../../database/connection.ts");
    const rows = await queryObject<{ count: string }>(
      "SELECT COUNT(*)::text as count FROM legal_statutes",
    );
    const count = parseInt(rows[0]?.count || "0", 10);
    if (count === 0) {
      return {
        status: "degraded",
        latency_ms: Date.now() - start,
        message: "legal_statutes table is empty — run seed_kenya_laws.ts",
      };
    }
    return {
      status: "ok",
      latency_ms: Date.now() - start,
      message: `${count} statutes loaded`,
    };
  } catch (_) {
    return {
      status: "down",
      latency_ms: Date.now() - start,
      message:
        "legal_statutes table missing — run migration 009_legal_statutes.sql",
    };
  }
}

function checkLLM(): HealthCheck & { model?: string } {
  const { ok, message } = validateLLMConfig();
  const model = hasOpenRouterKey()
    ? "openrouter (free models)"
    : Deno.env.get("OLLAMA_MODEL") || "llama3";
  return {
    status: ok ? "ok" : "degraded",
    message,
    model,
  };
}

export const handler: Handlers = {
  async GET(_req, _ctx) {
    const [dbCheck, legalKBCheck] = await Promise.all([
      checkDatabase(),
      checkLegalKB(),
    ]);
    const llmCheck = checkLLM();

    // Overall status: down if DB is down, degraded if anything else is off
    let overall: HealthStatus = "ok";
    if (dbCheck.status === "down") overall = "down";
    else if (
      dbCheck.status === "degraded" ||
      legalKBCheck.status !== "ok" ||
      llmCheck.status !== "ok"
    ) overall = "degraded";

    const runtimeConfig = validateRuntimeConfig();
    const report: HealthReport = {
      status: overall,
      timestamp: new Date().toISOString(),
      version: Deno.env.get("APP_VERSION") || "dev",
      runtime: {
        app_env: runtimeConfig.env.appEnv,
        production: runtimeConfig.env.isProduction,
        config_valid: runtimeConfig.isValid,
        warnings: runtimeConfig.warnings,
      },
      checks: {
        database: dbCheck,
        legal_knowledge_base: legalKBCheck,
        llm: llmCheck,
      },
    };

    return new Response(JSON.stringify(report, null, 2), {
      status: overall === "down" ? 503 : 200,
      headers: { "Content-Type": "application/json" },
    });
  },
};
