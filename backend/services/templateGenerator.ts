import { getTemplateById } from "../../database/models/template.ts";
import { askGeminiJSON } from "../engine/llm.ts";

type GenerateOptions = {
  tone?: string;
  language?: string;
};

const OPENAI_TIMEOUT_MS = Number(Deno.env.get("OPENAI_TIMEOUT_MS") ?? "10000");
const OPENAI_RETRIES = Number(Deno.env.get("OPENAI_RETRIES") ?? "2");
const OPENAI_RETRY_DELAY_MS = Number(
  Deno.env.get("OPENAI_RETRY_DELAY_MS") ?? "1000",
);

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function extractJsonFromText(text: string): unknown | null {
  const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = jsonMatch ? jsonMatch[1] : text;
  const objectMatch = String(candidate).match(/({[\s\S]*})/m);
  if (!objectMatch) return null;

  try {
    return JSON.parse(objectMatch[1]);
  } catch {
    return null;
  }
}

function validateTemplateResponse(json: unknown) {
  if (!json || typeof json !== "object") {
    throw new Error("OpenAI response did not contain a valid JSON object");
  }

  const result = json as Record<string, unknown>;
  const title = typeof result.title === "string" ? result.title.trim() : "";
  const content_html = typeof result.content_html === "string"
    ? result.content_html.trim()
    : "";
  const description = typeof result.description === "string"
    ? result.description.trim()
    : "";
  const category = typeof result.category === "string"
    ? result.category.trim()
    : "Generated";

  if (!title || !content_html) {
    throw new Error("OpenAI response did not include required template fields");
  }

  return {
    title,
    description,
    category,
    content_html,
  };
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timeout);
  }
}

async function callOpenAI(prompt: string) {
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) throw new Error("OPENAI_API_KEY not configured");

  const model = Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini";
  const body = {
    model,
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant that generates production-ready MOU HTML templates. Respond with valid JSON only, containing title, description, category, content_html.",
      },
      { role: "user", content: prompt },
    ],
    max_tokens: 1500,
    temperature: 0.2,
  };

  for (let attempt = 1; attempt <= OPENAI_RETRIES + 1; attempt++) {
    const res = await fetchWithTimeout(
      "https://api.openai.com/v1/chat/completions",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify(body),
      },
      OPENAI_TIMEOUT_MS,
    );

    const text = await res.text();
    if (res.ok) {
      const json = JSON.parse(text);
      const content = json.choices?.[0]?.message?.content || "";
      const parsed = extractJsonFromText(content);
      if (!parsed) {
        throw new Error("OpenAI returned non-JSON content");
      }
      return validateTemplateResponse(parsed);
    }

    const transient = [429, 502, 503, 504].includes(res.status);
    if (!transient || attempt > OPENAI_RETRIES) {
      throw new Error(`OpenAI error ${res.status}: ${text}`);
    }

    await delay(OPENAI_RETRY_DELAY_MS * attempt);
  }

  throw new Error("OpenAI request failed after retries");
}

export async function generateTemplate(
  prompt: string,
  baseTemplateId?: string,
  _opts?: GenerateOptions,
) {
  // If a base template id is provided, seed the prompt with its content
  let base = null;
  if (baseTemplateId) {
    base = await getTemplateById(baseTemplateId);
  }

  const provider = Deno.env.get("TEMPLATE_PROVIDER") || "mock";

  const fullPrompt = base
    ? `Improve and adapt the following MOU template to the user's prompt. Base template title: ${base.title}. Base content: ${base.content_html}\n\nUser request: ${prompt}`
    : `Create a production-ready MOU template based on: ${prompt}`;

  if (provider === "openai") {
    return await callOpenAI(fullPrompt);
  }

  if (provider === "ollama") {
    // Use the engine LLM helper which will prefer Gemini, then Ollama.
    const fallback = {
      title: `Generated: ${prompt.slice(0, 40)}`,
      description: `Auto-generated template for: ${prompt.slice(0, 80)}`,
      category: "Generated",
      content_html: `<h2>Generated MOU</h2><p>${prompt.slice(0, 200)}</p>`,
    };
    return await askGeminiJSON(fullPrompt, fallback);
  }

  // Mock generator: produce a friendly template without echoing the full
  // instruction prompt. If the prompt includes an "EXTRACTED TEXT:" marker,
  // use only the extracted text portion to seed the template body.
  const promptCore = ((): string => {
    const marker = "EXTRACTED TEXT:";
    if (prompt.includes(marker)) {
      const parts = prompt.split(marker);
      return parts[parts.length - 1].trim().slice(0, 1000);
    }
    // also handle "User request:" marker
    const userMarker = "User request:";
    if (prompt.includes(userMarker)) {
      const parts = prompt.split(userMarker);
      return parts[parts.length - 1].trim().slice(0, 1000);
    }
    return prompt.slice(0, 1000);
  })();

  const html = `
    <h2>Generated MOU</h2>
    <p>This is an auto-generated MOU template. Please review and edit.</p>
    <section>
      <h3>Parties</h3>
      <p>[Party A] and [Party B]</p>
    </section>
    <section>
      <h3>Purpose</h3>
      <p>${promptCore}</p>
    </section>
    <section>
      <h3>Terms</h3>
      <ol>
        <li>Term 1</li>
        <li>Term 2</li>
      </ol>
    </section>
  `;

  return {
    title: `Generated: ${promptCore.slice(0, 40)}`,
    description: `Auto-generated template for: ${promptCore.slice(0, 80)}`,
    category: "Generated",
    content_html: html,
  };
}
