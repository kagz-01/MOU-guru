// utils/logger.ts
// Structured, level-controlled logging utility for MOU-Guru.
// Replaces scattered console.log calls across the codebase.
// Control verbosity with the LOG_LEVEL env var (debug | info | warn | error).

type LogLevel = "debug" | "info" | "warn" | "error";

const LOG_LEVEL_ORDER: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

const configuredLevel = (Deno.env.get("LOG_LEVEL") || "info") as LogLevel;
const minLevel = LOG_LEVEL_ORDER[configuredLevel] ?? 1;

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVEL_ORDER[level] >= minLevel;
}

function formatMessage(
  level: LogLevel,
  context: string,
  message: string,
  meta?: unknown,
): string {
  const timestamp = new Date().toISOString();
  const levelTag = level.toUpperCase().padEnd(5);
  const base = `[${timestamp}] ${levelTag} [${context}] ${message}`;
  if (meta !== undefined) {
    const metaStr = typeof meta === "object"
      ? JSON.stringify(meta)
      : String(meta);
    return `${base} ${metaStr}`;
  }
  return base;
}

/**
 * Creates a scoped logger for a specific component.
 *
 * Usage:
 *   const log = createLogger("RiskAssessor");
 *   log.info("Found 3 obligations");
 *   log.warn("LLM fallback used", { reason: "timeout" });
 */
export function createLogger(context: string) {
  return {
    debug: (message: string, meta?: unknown) => {
      if (shouldLog("debug")) {
        console.debug(formatMessage("debug", context, message, meta));
      }
    },
    info: (message: string, meta?: unknown) => {
      if (shouldLog("info")) {
        console.log(formatMessage("info", context, message, meta));
      }
    },
    warn: (message: string, meta?: unknown) => {
      if (shouldLog("warn")) {
        console.warn(formatMessage("warn", context, message, meta));
      }
    },
    error: (message: string, meta?: unknown) => {
      if (shouldLog("error")) {
        console.error(formatMessage("error", context, message, meta));
      }
    },
  };
}

export type Logger = ReturnType<typeof createLogger>;
