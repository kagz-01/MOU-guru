import { askGeminiJSON } from "../engine/llm.ts";
import { logAIGeneration } from "../services/ai_telemetry.ts";
import { CircuitBreaker } from "./circuit_breaker.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") || "gemini-1.5-pro";

// Circuit breakers (shared state across all callLLM uses)
const geminiCb = new CircuitBreaker({
  failureThreshold: 3,
  successThreshold: 2,
  resetTimeout: 60000,
  timeout: 8000,
});

/**
 * Unified LLM call helper with circuit breaker, timeout, fallback, and telemetry.
 *
 * Wraps askGeminiJSON to provide:
 * - Circuit breaker protection (automatically skips failed providers)
 * - Hard timeout via fetchWithTimeout (8s max)
 * - Automatic fallback on circuit open or API failure
 * - Telemetry logging with model_used and status
 * - Response time tracking
 *
 * @param prompt The prompt to send to the LLM
 * @param fallback The fallback response if LLM fails
 * @param agentName Name of the agent calling (for telemetry)
 * @param mouId Optional MOU ID for telemetry correlation
 * @returns The LLM response or fallback
 */
export async function callLLM<T>(
  prompt: string,
  fallback: T,
  agentName: string,
  mouId?: string,
): Promise<T> {
  const start = Date.now();

  // If no Gemini key, immediately use Ollama fallback
  if (!GEMINI_API_KEY) {
    const duration = Date.now() - start;
    await logAIGeneration(
      mouId || "",
      prompt,
      JSON.stringify(fallback),
      "ollama",
      "fallback",
      duration,
      undefined,
    );
    console.log(
      `[callLLM] No Gemini key — using Ollama fallback for ${agentName}`,
    );
    return fallback;
  }

  // Try via circuit breaker
  try {
    const result = await geminiCb.execute<T>(
      async () => {
        const response = await askGeminiJSON<T>(prompt, fallback, {
          logTelemetry: true,
          mouId: mouId || undefined,
        });
        return response;
      },
      async () => {
        // Circuit breaker is OPEN — return fallback
        const duration = Date.now() - start;
        await logAIGeneration(
          mouId || "",
          prompt,
          JSON.stringify(fallback),
          "gemini",
          "fallback",
          duration,
          undefined,
        );
        console.warn(
          `[callLLM] Gemini circuit breaker OPEN for ${agentName} — using fallback`,
        );
        return fallback;
      },
    );

    const duration = Date.now() - start;

    // Success — log with model=gemini and status=success
    await logAIGeneration(
      mouId || "",
      prompt,
      JSON.stringify(result),
      "gemini",
      "success",
      duration,
      undefined,
    );
    console.log(`[callLLM] Gemini success for ${agentName} in ${duration}ms`);
    return result;
  } catch (error) {
    const duration = Date.now() - start;

    // All retries exhausted or circuit breaker tracked the failure
    const modelUsed = geminiCb.state === "OPEN" ? "gemini (open)" : "gemini";
    await logAIGeneration(
      mouId || "",
      prompt,
      JSON.stringify(fallback),
      modelUsed,
      "error",
      duration,
      undefined,
    );
    console.error(
      `[callLLM] Gemini failed for ${agentName} after retries/breaker:`,
      error,
    );
    return fallback;
  }
}
