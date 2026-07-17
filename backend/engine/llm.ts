// backend/engine/llm.ts

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

/**
 * Generic function to call Gemini with a highly-structured prompt and enforce JSON return.
 */
export async function askGeminiJSON<T>(
  prompt: string,
  fallbackResponse: T,
): Promise<T> {
  if (!GEMINI_API_KEY) {
    console.warn("[Engine LLM] No GEMINI_API_KEY found, returning fallback.");
    return fallbackResponse;
  }

  const enhancedPrompt =
    `${prompt}\n\nRETURN ONLY VALID JSON. Do not wrap in markdown fences (\`\`\`json). Just return the raw JSON object.`;

  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: enhancedPrompt }] }],
          generationConfig: {
            temperature: 0.1, // Keep it deterministic for agent tasks
          },
        }),
      },
    );

    if (!response.ok) {
      console.error("[Engine LLM] Gemini API error:", await response.text());
      return fallbackResponse;
    }

    const data = await response.json();
    const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!rawText) return fallbackResponse;

    // Clean up potential markdown if the model ignored instructions
    const cleanText = rawText.replace(/```json/g, "").replace(/```/g, "")
      .trim();

    return JSON.parse(cleanText) as T;
  } catch (error) {
    console.error("[Engine LLM] Failed to parse or fetch:", error);
    return fallbackResponse;
  }
}
