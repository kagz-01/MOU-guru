// utils/circuit_breaker.ts
// A simple circuit breaker and retry wrapper for external services.

import { createLogger } from "./logger.ts";
const log = createLogger("CircuitBreaker");

interface RetryOptions<T> {
  maxRetries?: number;
  baseDelayMs?: number;
  serviceName?: string;
  fallback?: T;
}

export async function withRetry<T>(
  operation: () => Promise<T>,
  options: RetryOptions<T> = {},
): Promise<T> {
  const maxRetries = options.maxRetries ?? 3;
  const baseDelayMs = options.baseDelayMs ?? 1000;
  const serviceName = options.serviceName ?? "ExternalService";

  let attempt = 0;

  while (attempt < maxRetries) {
    try {
      return await operation();
    } catch (e) {
      attempt++;
      const errorMessage = e instanceof Error ? e.message : String(e);
      log.warn(
        `[${serviceName}] Call failed (attempt ${attempt}/${maxRetries}): ${errorMessage}`,
      );

      if (attempt >= maxRetries) {
        log.error(`[${serviceName}] Max retries reached. Failing.`);
        if (options.fallback !== undefined) {
          log.warn(`[${serviceName}] Returning fallback value.`);
          return options.fallback;
        }
        throw e;
      }

      // Exponential backoff: 1s, 2s, 4s...
      const delay = baseDelayMs * Math.pow(2, attempt - 1);
      log.info(`[${serviceName}] Waiting ${delay}ms before retry...`);
      await new Promise((res) => setTimeout(res, delay));
    }
  }

  throw new Error("Unreachable");
}
