import { askGeminiJSON } from "../engine/llm.ts";
import { logAIGeneration } from "../services/ai_telemetry.ts";
import { hasOpenRouterKey } from "../engine/openrouter.ts";

const OLLAMA_URL = Deno.env.get("OLLAMA_URL");

/**
 * Unified LLM call helper with circuit breaker, timeout, fallback, and telemetry.
 *
 * Wraps askGeminiJSON (OpenRouter → Ollama chain) to provide:
 * - Hard timeout via fetchWithTimeout
 * - Automatic fallback on provider failure
 * - Telemetry logging with provider and status
 * - Response time tracking
 */
export async function callLLM<T>(
  prompt: string,
  fallback: T,
  agentName: string,
  mouId?: string,
): Promise<T> {
  const start = Date.now();

  // If no LLM configured, return fallback immediately
  if (!hasOpenRouterKey() && !OLLAMA_URL) {
    const duration = Date.now() - start;
    await logAIGeneration(
      mouId || "",
      prompt,
      JSON.stringify(fallback),
      "none",
      "fallback",
      duration,
      undefined,
    );
    console.log(
      `[callLLM] No LLM configured — using fallback for ${agentName}`,
    );
    return fallback;
  }

  try {
    const result = await askGeminiJSON<T>(prompt, fallback, {
      logTelemetry: true,
      mouId: mouId || undefined,
    });

    const duration = Date.now() - start;
    const provider = hasOpenRouterKey() ? "openrouter" : "ollama";
    await logAIGeneration(
      mouId || "",
      prompt,
      JSON.stringify(result),
      provider,
      "success",
      duration,
      undefined,
    );
    console.log(
      `[callLLM] ${provider} success for ${agentName} in ${duration}ms`,
    );
    return result;
  } catch (error) {
    const duration = Date.now() - start;
    await logAIGeneration(
      mouId || "",
      prompt,
      JSON.stringify(fallback),
      "error",
      "error",
      duration,
      undefined,
    );
    console.error(
      `[callLLM] All providers failed for ${agentName}:`,
      error,
    );
    return fallback;
  }
}
