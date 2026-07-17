// backend/engine/llm.ts

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
// Override model via env for easy testing/downgrade. Default to gemini-1.5-pro.
const GEMINI_MODEL = Deno.env.get("GEMINI_MODEL") || "gemini-1.5-pro";
const MAX_RETRIES = 2;

/**
 * Validates LLM configuration at startup.
 * Call this once before enabling agents to avoid silent failures.
 */
export function validateLLMConfig(): { ok: boolean; message: string } {
  if (!GEMINI_API_KEY) {
    return {
      ok: false,
      message:
        "GEMINI_API_KEY is not set — agents will use fallback responses.",
    };
  }
  return {
    ok: true,
    message: `LLM configured: model=${GEMINI_MODEL}`,
  };
}

/**
 * Generic function to call Gemini with a highly-structured prompt and enforce JSON return.
 * Automatically falls back to the provided fallback value on any error.
 */
export async function askGeminiJSON<T>(
  prompt: string,
  fallbackResponse: T,
): Promise<T> {
  if (!GEMINI_API_KEY) {
    console.warn("[Engine LLM] No GEMINI_API_KEY — using fallback response.");
    return fallbackResponse;
  }

  const enhancedPrompt =
    `${prompt}\n\nRETURN ONLY VALID JSON. Do not wrap in markdown fences (\`\`\`json). Just return the raw JSON object or array.`;

  const apiUrl =
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const response = await fetch(apiUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: enhancedPrompt }] }],
          generationConfig: {
            temperature: 0.1, // Keep deterministic for agent tasks
          },
        }),
      });

      if (!response.ok) {
        const errText = await response.text();
        // Don't retry on auth errors or model-not-found — log and fall back immediately
        if (response.status === 400 || response.status === 404) {
          console.error(
            `[Engine LLM] Unrecoverable Gemini error (${response.status}). ` +
              `Check GEMINI_MODEL="${GEMINI_MODEL}" and your API key. Body: ${
                errText.slice(0, 200)
              }`,
          );
          return fallbackResponse;
        }
        console.warn(
          `[Engine LLM] Gemini API error (attempt ${attempt}/${MAX_RETRIES}) status=${response.status}`,
        );
        if (attempt < MAX_RETRIES) {
          await new Promise((r) => setTimeout(r, 1000 * attempt)); // exponential backoff
          continue;
        }
        return fallbackResponse;
      }

      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

      if (!rawText) {
        console.warn(
          "[Engine LLM] Empty response from Gemini. Using fallback.",
        );
        return fallbackResponse;
      }

      // Strip any markdown fencing if the model ignored instructions
      const cleanText = rawText.replace(/```json/g, "").replace(/```/g, "")
        .trim();
      return JSON.parse(cleanText) as T;
    } catch (error) {
      console.warn(
        `[Engine LLM] Network/parse error (attempt ${attempt}/${MAX_RETRIES}):`,
        error instanceof Error ? error.message : error,
      );
      if (attempt < MAX_RETRIES) {
        await new Promise((r) => setTimeout(r, 1000 * attempt));
      }
    }
  }

  console.warn("[Engine LLM] All retries exhausted. Using fallback response.");
  return fallbackResponse;
}
