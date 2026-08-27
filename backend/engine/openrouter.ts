// backend/engine/openrouter.ts
// OpenRouter provider with automatic free-model rotation and fallback to Ollama.

const OPENROUTER_API_KEY = Deno.env.get("OPENROUTER_API_KEY");
const OPENROUTER_BASE_URL = "https://openrouter.ai/api/v1";

// ─── Curated free models (rotated in priority order) ────────────────────────
// Models are tried top-to-bottom. Update this list as free models change on
// OpenRouter. The special slug "openrouter/random" picks any available free model.
const FREE_MODELS = [
  "google/gemma-4-31b-it:free",
  "nvidia/nemotron-3-ultra-550b-a55b:free",
  "nvidia/nemotron-3-super-120b-a12b:free",
  "nvidia/nemotron-3.5-lightning:free",
  "poolside/laguna-s-2.1:free",
  "poolside/laguna-xs-2.1:free",
  "cohere/north-mini-code:free",
  "minimax/minimax-m3:free",
  "dots-studio/dots-3-note-preview:free",
  "thinkingmachines/inkling:free",
  "z-ai/glm-5.2:free",
  "nvidia/nemotron-3-nano-30b-a3b:free",
  "openai/gpt-oss-20b:free",
] as const;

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

function stripMarkdownFences(text: string): string {
  return text.replace(/```json/g, "").replace(/```/g, "").trim();
}

// ─── Core request function ──────────────────────────────────────────────────

interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OpenRouterRequestOptions {
  model?: string;
  temperature?: number;
  maxTokens?: number;
  responseFormat?: { type: string };
  timeoutMs?: number;
}

/**
 * Send a raw chat-completion request to OpenRouter.
 * Rotates through free models if the specified model fails.
 * Returns the assistant message content as a string.
 */
export async function openrouterChat(
  messages: OpenRouterMessage[],
  options?: OpenRouterRequestOptions,
): Promise<{ content: string; model: string }> {
  if (!OPENROUTER_API_KEY) {
    throw new Error("OPENROUTER_API_KEY is not configured");
  }

  const requestedModel = options?.model;
  const models = requestedModel
    ? [requestedModel, ...FREE_MODELS.filter((m) => m !== requestedModel)]
    : [...FREE_MODELS];

  const lastErrors: unknown[] = [];

  for (const model of models) {
    const body: Record<string, unknown> = {
      model,
      messages,
      temperature: options?.temperature ?? 0.1,
    };
    if (options?.maxTokens) body.max_tokens = options.maxTokens;
    if (options?.responseFormat) body.response_format = options.responseFormat;

    try {
      const resp = await fetchWithTimeout(
        `${OPENROUTER_BASE_URL}/chat/completions`,
        {
          method: "POST",
          headers: {
            Authorization: `Bearer ${OPENROUTER_API_KEY}`,
            "Content-Type": "application/json",
            "HTTP-Referer": Deno.env.get("APP_BASE") || "http://localhost:8000",
            "X-OpenRouter-Title": "MOU-Guru",
          },
          body: JSON.stringify(body),
        },
        options?.timeoutMs ?? 15000,
      );

      if (!resp.ok) {
        const errText = await resp.text();
        console.warn(`[OpenRouter] ${model} returned ${resp.status}: ${errText.slice(0, 200)}`);
        lastErrors.push(new Error(`${resp.status}: ${errText.slice(0, 200)}`));
        continue;
      }

      const json = await resp.json();
      const content = json.choices?.[0]?.message?.content;
      if (!content) {
        lastErrors.push(new Error("Empty content"));
        continue;
      }
      return { content, model: json.model ?? model };
    } catch (err) {
      console.warn(`[OpenRouter] ${model} failed:`, err instanceof Error ? err.message : err);
      lastErrors.push(err);
      continue;
    }
  }

  throw new Error(
    `All OpenRouter models failed. Last: ${
      lastErrors.length > 0
        ? (lastErrors[lastErrors.length - 1] instanceof Error
          ? lastErrors[lastErrors.length - 1].message
          : String(lastErrors[lastErrors.length - 1]))
        : "no models attempted"
    }`,
  );
}

// ─── High-level helpers used by llm.ts and other modules ────────────────────

/**
 * Try each free model in order. Returns the first successful JSON parse.
 * On all failures, throws so the caller can fall back to Ollama.
 */
export async function askOpenRouterJSON<T>(
  prompt: string,
  fallbackResponse: T,
  options?: {
    temperature?: number;
    maxTokens?: number;
    timeoutMs?: number;
    models?: readonly string[];
  },
): Promise<T> {
  const models = options?.models ?? FREE_MODELS;
  const lastError: unknown[] = [];

  for (const model of models) {
    try {
      const { content } = await openrouterChat(
        [
          {
            role: "user",
            content:
              `${prompt}\n\nRETURN ONLY VALID JSON. Do not include markdown fences. Just return the raw JSON.`,
          },
        ],
        {
          model,
          temperature: options?.temperature ?? 0.1,
          maxTokens: options?.maxTokens,
          timeoutMs: options?.timeoutMs ?? 15000,
        },
      );

      const clean = stripMarkdownFences(content);
      return JSON.parse(clean) as T;
    } catch (err) {
      console.warn(
        `[OpenRouter] Model ${model} failed:`,
        err instanceof Error ? err.message : err,
      );
      lastError.push(err);
      continue; // try next model
    }
  }

  // All models failed — throw so caller can use Ollama / local fallback
  throw new Error(
    `All OpenRouter free models failed. Last error: ${
      lastError.length > 0
        ? (lastError[lastError.length - 1] instanceof Error
          ? lastError[lastError.length - 1].message
          : String(lastError[lastError.length - 1]))
        : "no models attempted"
    }`,
  );
}

/**
 * Non-JSON text completion — tries each free model in order.
 * Useful for follow-up questions, summaries, etc.
 */
export async function askOpenRouterText(
  prompt: string,
  options?: {
    temperature?: number;
    maxTokens?: number;
    timeoutMs?: number;
    models?: readonly string[];
  },
): Promise<string> {
  const models = options?.models ?? FREE_MODELS;
  const lastError: unknown[] = [];

  for (const model of models) {
    try {
      const { content } = await openrouterChat(
        [{ role: "user", content: prompt }],
        {
          model,
          temperature: options?.temperature ?? 0.4,
          maxTokens: options?.maxTokens,
          timeoutMs: options?.timeoutMs ?? 15000,
        },
      );
      return content.trim();
    } catch (err) {
      console.warn(
        `[OpenRouter] Text model ${model} failed:`,
        err instanceof Error ? err.message : err,
      );
      lastError.push(err);
      continue;
    }
  }

  throw new Error(
    `All OpenRouter free models failed for text. Last: ${
      lastError.length > 0
        ? (lastError[lastError.length - 1] instanceof Error
          ? lastError[lastError.length - 1].message
          : String(lastError[lastError.length - 1]))
        : "no models"
    }`,
  );
}

export function hasOpenRouterKey(): boolean {
  return !!OPENROUTER_API_KEY;
}
