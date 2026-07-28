import { assertEquals } from "https://deno.land/std@0.216.0/assert/mod.ts";

Deno.test({
  name: "askGeminiJSON falls back to Ollama when Gemini returns 404",
  async fn() {
    const originalGeminiKey = Deno.env.get("GEMINI_API_KEY");
    const originalOllamaUrl = Deno.env.get("OLLAMA_URL");
    Deno.env.set("GEMINI_API_KEY", "mock-key");
    Deno.env.set("OLLAMA_URL", "http://127.0.0.1:11434");

    let callCount = 0;
    const fetchStub = (_url: string, _init?: RequestInit) => {
      callCount += 1;
      if (callCount === 1) {
        return new Response(
          JSON.stringify({ error: { message: "model not found" } }),
          { status: 404, headers: { "Content-Type": "application/json" } },
        );
      }
      return new Response(
        JSON.stringify({ response: JSON.stringify({ ok: true }) }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    };

    const originalFetch = globalThis.fetch;
    globalThis.fetch = fetchStub as unknown as typeof fetch;

    try {
      const mod = await import("../../backend/engine/llm.ts");
      const result = await mod.askGeminiJSON("prompt", { fallback: true });
      assertEquals(result as unknown, { ok: true } as unknown);
      assertEquals(callCount, 2);
    } finally {
      globalThis.fetch = originalFetch;
      if (originalGeminiKey === null) Deno.env.delete("GEMINI_API_KEY");
      else Deno.env.set("GEMINI_API_KEY", String(originalGeminiKey));
      if (originalOllamaUrl === null) Deno.env.delete("OLLAMA_URL");
      else Deno.env.set("OLLAMA_URL", String(originalOllamaUrl));
    }
  },
});
