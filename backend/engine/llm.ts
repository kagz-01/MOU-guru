// backend/engine/llm.ts
import {
  logAIGeneration,
  searchSimilarClauses,
} from "../services/ai_telemetry.ts";
import { CircuitBreaker } from "../utils/circuit_breaker.ts";
const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
// Override model via env for easy testing/downgrade. Default to gemini-1.5-pro.
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") || "gemini-1.5-pro";
const OLLAMA_URL = Deno.env.get("OLLAMA_URL");
const OLLAMA_MODEL = Deno.env.get("OLLAMA_MODEL") || "llama3";
const MAX_RETRIES = 2;

// Circuit breakers for each LLM provider to prevent cascading failures
const geminiCb = new CircuitBreaker({
  failureThreshold: 3,
  successThreshold: 2,
  resetTimeout: 60000, // 1 minute before retrying after open
  timeout: 8000, // fail the call after 8s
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
  if (!GEMINI_API_KEY && !OLLAMA_URL) {
    return {
      ok: false,
      message:
        "No LLM configured — set GEMINI_API_KEY or OLLAMA_URL for AI features.",
    };
  }
  const active = GEMINI_API_KEY
    ? `gemini:${GEMINI_MODEL}`
    : `ollama:${OLLAMA_MODEL}`;
  return {
    ok: true,
    message: `LLM configured: ${active}`,
  };
}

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

/**
 * Generic function to call Gemini with a highly-structured prompt and enforce JSON return.
 * Automatically falls back to the provided fallback value on any error. If Gemini returns
 * model-not-found or 400/404, will attempt Ollama if configured.
 */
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

export async function askGeminiJSON<T>(
  prompt: string,
  fallbackResponse: T,
  options?: { mouId?: string; ragCategory?: string; logTelemetry?: boolean },
): Promise<T> {
  if (!GEMINI_API_KEY) {
    console.warn(
      "[Engine LLM] No GEMINI_API_KEY — falling back to Ollama or default.",
    );
    return await askOllamaJSON(prompt, fallbackResponse);
  }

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

  const apiUrl =
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  return await geminiCb.execute<T>(async () => {
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const response = await fetchWithTimeout(apiUrl, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [{ parts: [{ text: enhancedPrompt }] }],
            generationConfig: {
              temperature: 0.1, // Keep deterministic for agent tasks
            },
          }),
        }, 8000);

        if (!response.ok) {
          const errText = await response.text();
          // Don't retry on auth errors or model-not-found — log and fall back immediately
          if (response.status === 400 || response.status === 404) {
            console.warn(
              `[Engine LLM] Gemini returned ${response.status}. Checking Ollama fallback. Message: ${
                errText.slice(0, 200)
              }`,
            );
            // Switch to Ollama fallback by throwing
            throw new Error(`Gemini ${response.status}`);
          }
          console.warn(
            `[Engine LLM] Gemini API error (attempt ${attempt}/${MAX_RETRIES}) status=${response.status}`,
          );
          if (attempt < MAX_RETRIES) {
            await new Promise((r) => setTimeout(r, 1000 * attempt)); // exponential backoff
            continue;
          }
          throw new Error(
            `Gemini API error after ${MAX_RETRIES} attempts: ${
              errText.slice(0, 200)
            }`,
          );
        }

        const data = await response.json();
        const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

        if (!rawText) {
          console.warn(
            "[Engine LLM] Empty response from Gemini. Trying Ollama fallback.",
          );
          throw new Error("Empty Gemini response");
        }

        // Strip any markdown fencing if the model ignored instructions
        const cleanText = rawText.replace(/```json/g, "").replace(/```/g, "")
          .trim();

        if (options?.logTelemetry && options?.mouId) {
          // Run asynchronously so it doesn't block the response
          logAIGeneration(
            options.mouId || "",
            enhancedPrompt,
            cleanText,
            "gemini",
            "success",
            0,
            undefined,
          ).catch(console.error);
        }

        return JSON.parse(cleanText) as T;
      } catch (error) {
        console.warn(
          `[Engine LLM] Network/parse error (attempt ${attempt}/${MAX_RETRIES}):`,
          error instanceof Error ? error.message : error,
        );
        if (attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, 1000 * attempt));
          continue;
        }
        throw error; // re-throw after all retries exhausted - circuit breaker will track this failure
      }
    }
    throw new Error("Unreachable"); // TypeScript satisfaction
  }, () => {
    console.warn(
      "[Engine LLM] Gemini circuit breaker open — falling back to Ollama or default",
    );
    return askOllamaJSON(prompt, fallbackResponse);
  });
}

/**
 * Unified LLM call helper with circuit breaker, timeout, fallback, and telemetry.
 * Used by all agents to standardize LLM interactions.
 * Note: Uses the existing logAIGeneration signature (3 arguments: mouId, prompt, generatedText).
 */
export async function callLLM<T>(
  prompt: string,
  fallback: T,
  agentName: string,
  mouId?: string,
): Promise<T> {
  const start = Date.now();

  // If no Gemini key, immediately use Ollama fallback
  if (!Deno.env.get("GEMINI_API_KEY")) {
    const duration = Date.now() - start;
    await logAIGeneration(
      mouId || "",
      prompt,
      JSON.stringify(fallback),
      "ollama",
      "fallback",
      duration,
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
    );
    console.error(
      `[callLLM] Gemini failed for ${agentName} after retries/breaker:`,
      error,
    );
    return fallback;
  }
}
