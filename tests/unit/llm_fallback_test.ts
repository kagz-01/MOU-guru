import { assertEquals } from "https://deno.land/std@0.216.0/assert/mod.ts";

Deno.test({
  name: "askGeminiJSON falls back to Ollama when OpenRouter fails",
  async fn() {
    const originalOpenRouterKey = Deno.env.get("OPENROUTER_API_KEY");
    const originalOllamaUrl = Deno.env.get("OLLAMA_URL");
    Deno.env.set("OPENROUTER_API_KEY", "mock-key");
    Deno.env.set("OLLAMA_URL", "http://127.0.0.1:11434");

    let callCount = 0;
    const fetchStub = (_url: string | URL | Request, _init?: RequestInit) => {
      callCount += 1;
      const url = typeof _url === "string" ? _url : _url.toString();
      // OpenRouter calls fail
      if (url.includes("openrouter.ai")) {
        return new Response(
          JSON.stringify({ error: { message: "model not found" } }),
          { status: 404, headers: { "Content-Type": "application/json" } },
        );
      }
      // Ollama calls succeed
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
    } finally {
      globalThis.fetch = originalFetch;
      if (originalOpenRouterKey === null) Deno.env.delete("OPENROUTER_API_KEY");
      else Deno.env.set("OPENROUTER_API_KEY", String(originalOpenRouterKey));
      if (originalOllamaUrl === null) Deno.env.delete("OLLAMA_URL");
      else Deno.env.set("OLLAMA_URL", String(originalOllamaUrl));
    }
  },
});
