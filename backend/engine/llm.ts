// backend/engine/llm.ts
// Unified LLM layer: OpenRouter free models (primary) → Ollama (fallback).
import {
  logAIGeneration,
  searchSimilarClauses,
} from "../services/ai_telemetry.ts";
import { CircuitBreaker } from "../utils/circuit_breaker.ts";
import {
  askOpenRouterJSON,
  hasOpenRouterKey,
} from "./openrouter.ts";

const OLLAMA_URL = Deno.env.get("OLLAMA_URL");
const OLLAMA_MODEL = Deno.env.get("OLLAMA_MODEL") || "llama3";

// Circuit breakers for each LLM provider to prevent cascading failures
const openrouterCb = new CircuitBreaker({
  failureThreshold: 3,
  successThreshold: 2,
  resetTimeout: 60000,
  timeout: 15000,
});

const ollamaCb = new CircuitBreaker({
  failureThreshold: 3,
  successThreshold: 2,
  resetTimeout: 60000,
  timeout: 5000,
});

/**
 * Validates LLM configuration at startup.
 * Call this once before enabling agents to avoid silent failures.
 */
export function validateLLMConfig(): { ok: boolean; message: string } {
  if (!hasOpenRouterKey() && !OLLAMA_URL) {
    return {
      ok: false,
      message:
        "No LLM configured — set OPENROUTER_API_KEY or OLLAMA_URL for AI features.",
    };
  }
  const active = hasOpenRouterKey()
    ? "openrouter (free models)"
    : `ollama:${OLLAMA_MODEL}`;
  return {
    ok: true,
    message: `LLM configured: ${active}`,
  };
}

// ─── Ollama fallback ────────────────────────────────────────────────────────

async function askOllamaJSON<T>(
  prompt: string,
  fallbackResponse: T,
): Promise<T> {
  if (!OLLAMA_URL) {
    return fallbackResponse;
  }
  return await ollamaCb.execute<T>(async () => {
    const url = `${OLLAMA_URL.replace(/\/+$/, "")}/api/generate`;
    const resp = await fetchWithTimeout(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: OLLAMA_MODEL,
        prompt,
        stream: false,
        format: "json",
      }),
    }, 5000);

    if (!resp.ok) {
      console.warn(`[Engine LLM] Ollama API returned status ${resp.status}`);
      throw new Error(`Ollama returned ${resp.status}`);
    }

    const json = await resp.json();
    const raw = json.response || json[0]?.response || "";
    const clean = String(raw).replace(/```json/g, "").replace(/```/g, "")
      .trim();
    try {
      return JSON.parse(clean) as T;
    } catch (e) {
      console.warn(
        "[Engine LLM] Ollama returned non-JSON or unparsable output, falling back",
        e,
      );
      throw new Error("Ollama non-JSON response");
    }
  }, () => {
    console.warn(
      "[Engine LLM] Ollama circuit breaker open — using fallback response",
    );
    return fallbackResponse;
  });
}

// ─── Helpers ────────────────────────────────────────────────────────────────

function fetchWithTimeout(
  input: RequestInfo,
  init: RequestInit,
  ms: number,
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    return fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

/**
 * Primary LLM entry-point.
 * Tries OpenRouter free models → Ollama → hardcoded fallback.
 * Named `askGeminiJSON` for backward compatibility with existing imports.
 */
export async function askGeminiJSON<T>(
  prompt: string,
  fallbackResponse: T,
  options?: { mouId?: string; ragCategory?: string; logTelemetry?: boolean },
): Promise<T> {
  // ── RAG enrichment ──────────────────────────────────────────────────
  let ragContext = "";
  if (options?.ragCategory) {
    const similar = await searchSimilarClauses(options.ragCategory);
    if (similar.length > 0) {
      ragContext =
        "\n\nConsider these previously successful similar clauses for context:\n" +
        similar.map((s) => `- ${s.clause_text}`).join("\n");
    }
  }

  const enhancedPrompt =
    `${prompt}${ragContext}\n\nRETURN ONLY VALID JSON. Do not include markdown fences (triple backticks). Just return the raw JSON object or array.`;

  // ── Try OpenRouter free models ──────────────────────────────────────
  if (hasOpenRouterKey()) {
    try {
      const result = await openrouterCb.execute<T>(
        async () => {
          return await askOpenRouterJSON<T>(enhancedPrompt, fallbackResponse, {
            temperature: 0.1,
            timeoutMs: 15000,
          });
        },
        () => {
          console.warn(
            "[Engine LLM] OpenRouter circuit breaker open — falling back to Ollama",
          );
          throw new Error("OpenRouter circuit breaker open");
        },
      );

      if (options?.logTelemetry && options?.mouId) {
        logAIGeneration(
          options.mouId,
          enhancedPrompt,
          JSON.stringify(result),
          "openrouter",
          "success",
          0,
          undefined,
        ).catch(console.error);
      }

      return result;
    } catch (err) {
      console.warn(
        "[Engine LLM] OpenRouter failed, trying Ollama fallback:",
        err instanceof Error ? err.message : err,
      );
    }
  }

  // ── Fallback: Ollama ────────────────────────────────────────────────
  return await askOllamaJSON(enhancedPrompt, fallbackResponse);
}

/**
 * Unified LLM call helper with circuit breaker, timeout, fallback, and telemetry.
 * Used by all agents to standardize LLM interactions.
 */
export async function callLLM<T>(
  prompt: string,
  fallback: T,
  agentName: string,
  mouId?: string,
): Promise<T> {
  const start = Date.now();

  // If no OpenRouter key and no Ollama, return fallback immediately
  if (!hasOpenRouterKey() && !OLLAMA_URL) {
    const duration = Date.now() - start;
    await logAIGeneration(
      mouId || "",
      prompt,
      JSON.stringify(fallback),
      "none",
      "fallback",
      duration,
    );
    console.log(
      `[callLLM] No LLM configured — using fallback for ${agentName}`,
    );
    return fallback;
  }

  // Try via askGeminiJSON (which handles OpenRouter → Ollama chain)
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
    );
    console.error(
      `[callLLM] All providers failed for ${agentName}:`,
      error,
    );
    return fallback;
  }
}
