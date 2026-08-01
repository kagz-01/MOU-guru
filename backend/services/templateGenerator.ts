import { getTemplateById } from "../../database/models/template.ts";

type GenerateOptions = {
  tone?: string;
  language?: string;
};

async function callOpenAI(prompt: string) {
  const key = Deno.env.get("OPENAI_API_KEY");
  if (!key) throw new Error("OPENAI_API_KEY not configured");

  const body = {
    model: Deno.env.get("OPENAI_MODEL") || "gpt-4o-mini",
    messages: [
      {
        role: "system",
        content:
          "You are a helpful assistant that generates production-ready MOU HTML templates. Respond with JSON: { title, description, category, content_html }",
      },
      { role: "user", content: prompt },
    ],
    max_tokens: 1500,
    temperature: 0.2,
  };

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${key}`,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`OpenAI error: ${res.status} ${txt}`);
  }

  const json = await res.json();
  const content = json.choices?.[0]?.message?.content || "";
  // attempt to parse JSON from the assistant
  try {
    return JSON.parse(content);
  } catch {
    // fallback: wrap content as content_html
    return {
      title: "Generated MOU",
      description: "",
      category: "Generated",
      content_html: content,
    };
  }
}

export async function generateTemplate(
  prompt: string,
  baseTemplateId?: string,
  opts?: GenerateOptions,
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

  // Mock generator: simple templating
  const html = `
    <h2>${prompt}</h2>
    <p>This is an auto-generated MOU template. Please review and edit.</p>
    <section>
      <h3>Parties</h3>
      <p>[Party A] and [Party B]</p>
    </section>
    <section>
      <h3>Purpose</h3>
      <p>${prompt}</p>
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
    title: `Generated: ${prompt.slice(0, 40)}`,
    description: `Auto-generated template for: ${prompt.slice(0, 80)}`,
    category: "Generated",
    content_html: html,
  };
}
