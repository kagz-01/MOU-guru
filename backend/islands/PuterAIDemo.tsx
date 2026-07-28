import { useState } from "preact/hooks";

export default function PuterAIDemo() {
  const [prompt, setPrompt] = useState(
    "Explain why a Memorandum of Understanding is important for enterprise organizations.",
  );
  const [response, setResponse] = useState("");
  const [loading, setLoading] = useState(false);

  const handleAnalyze = async () => {
    setLoading(true);
    setResponse("");
    try {
      // @ts-ignore: Puter.js is injected globally at runtime via CDN
      if (typeof puter === "undefined") {
        setResponse("Error: Puter.js failed to load.");
        setLoading(false);
        return;
      }

      // @ts-ignore: The global Puter.js runtime is not typed in this repo
      const result = await puter.ai.chat(prompt, { model: "gpt-4o-mini" });
      setResponse(result?.message?.content || result?.text || String(result));
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      setResponse(`Error: ${message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div class="border-4 border-foreground p-8 bg-background text-foreground space-y-6">
      <h3 class="text-3xl font-serif font-black uppercase">
        Try Public AI Demo
      </h3>
      <p class="opacity-80">
        Test basic AI capabilities directly in your browser. (Powered by
        Puter.js - no signup required for this demo).
      </p>

      <div class="space-y-4">
        <textarea
          class="w-full border-2 border-foreground p-4 bg-muted text-foreground focus:outline-none focus:ring-2 focus:ring-primary min-h-[120px]"
          value={prompt}
          onInput={(e) => setPrompt((e.target as HTMLTextAreaElement).value)}
          placeholder="Enter a clause to analyze..."
        />

        <button
          type="button"
          onClick={handleAnalyze}
          disabled={loading}
          class="btn px-8 py-4 w-full md:w-auto uppercase tracking-wider font-bold"
        >
          {loading ? "Analyzing..." : "Analyze Clause"}
        </button>
      </div>

      {response && (
        <div class="mt-6 p-6 border-2 border-primary bg-primary/10">
          <h4 class="font-bold uppercase mb-2 text-primary">AI Output:</h4>
          <div class="whitespace-pre-wrap">{response}</div>
        </div>
      )}
    </div>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
