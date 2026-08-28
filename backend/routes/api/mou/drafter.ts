// backend/routes/api/mou/drafter.ts
// Conversational AI MOU Drafter — multi-turn chat that gathers requirements then generates.
import { Handlers } from "$fresh/server.ts";
import { askOpenRouterJSON, askOpenRouterText, hasOpenRouterKey } from "../../../engine/openrouter.ts";
import { generateTemplate } from "../../../services/templateGenerator.ts";
import { extractToken } from "../../../../utils/auth_helpers.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { createInMemoryRateLimiter } from "../../../../utils/guards.ts";

const rateLimiter = createInMemoryRateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
});

type ChatMessage = {
  role: "user" | "assistant";
  content: string;
};

type DrafterRequest = {
  messages: ChatMessage[];
  action: "chat" | "generate";
};

const SYSTEM_PROMPT = `You are M-Guru, an expert legal drafting assistant specializing in Memoranda of Understanding (MOUs) under Kenyan and East African law.

YOUR ROLE:
- Guide the user through creating a professional MOU by asking clarifying questions
- Be warm, professional, and concise
- Ask ONE question at a time to avoid overwhelming the user
- Build on previous answers — never repeat questions

AVAILABLE AGREEMENT TYPES:
- NDA (Non-Disclosure Agreement)
- Service Agreement (SLA)
- Joint Venture
- Supply Agreement
- Partnership Agreement
- Employment Agreement
- Licensing Agreement
- Research Collaboration
- Government/PPP
- Other

INFORMATION TO GATHER (in natural order):
1. Type of agreement (match to one of the types above)
2. Names of the parties (Party A and Party B)
3. Purpose and scope of the collaboration
4. Duration / term of the agreement
5. Key obligations for each party
6. Financial arrangements (if any — revenue share, payment terms, funding)
7. Intellectual property ownership / licensing
8. Confidentiality requirements
9. Governing law and dispute resolution
10. Any special clauses (non-compete, exclusivity, termination triggers)

CONVERSATION FLOW:
- Start by greeting the user and asking what type of agreement they need
- After gathering enough details (usually 5-8 exchanges), summarize what you've collected
- When you have sufficient information, set "ready" to true in your JSON response
- Be conversational but efficient — don't ask for information the user has already provided

LEGAL CONTEXT (Kenya):
- Reference the Kenya Contract Act (Cap 23) where relevant
- For data-related agreements, mention the Kenya Data Protection Act, 2019
- For IP clauses, reference the Industrial Property Act, 2001
- For partnerships, reference the Partnership Act (Cap 29)

RESPONSE FORMAT:
You MUST respond with ONLY a valid JSON object (no markdown, no code fences):
{
  "reply": "Your conversational message to the user",
  "ready": false,
  "collected": {
    "agreement_type": "NDA|Service Agreement|Joint Venture|Supply Agreement|Partnership Agreement|Employment Agreement|Licensing Agreement|Research Collaboration|Government/PPP|Other or null",
    "party_a": "Party A name or null",
    "party_b": "Party B name or null",
    "title": "agreement title or null",
    "purpose": "purpose/scope description or null",
    "duration": "duration or null",
    "governing_law": "governing law or null",
    "confidentiality": true or false,
    "ip_terms": "IP ownership terms or null",
    "termination_clause": "termination terms or null",
    "renewal_terms": "renewal terms or null"
  }
}

Set "ready" to true ONLY when you have enough information to generate a complete MOU (at minimum: both party names, purpose, and duration).`;

function extractCollectedInfo(messages: ChatMessage[]): string {
  const info: string[] = [];
  for (const msg of messages) {
    if (msg.role === "assistant") {
      try {
        const parsed = JSON.parse(msg.content);
        if (parsed.collected) {
          const c = parsed.collected;
          if (c.agreement_type) info.push(`Type: ${c.agreement_type}`);
          if (c.party_a) info.push(`Party A: ${c.party_a}`);
          if (c.party_b) info.push(`Party B: ${c.party_b}`);
          if (c.title) info.push(`Title: ${c.title}`);
          if (c.purpose) info.push(`Purpose: ${c.purpose}`);
          if (c.duration) info.push(`Duration: ${c.duration}`);
          if (c.governing_law) info.push(`Governing Law: ${c.governing_law}`);
          if (c.confidentiality) info.push(`Confidentiality: Yes`);
          if (c.ip_terms) info.push(`IP Terms: ${c.ip_terms}`);
          if (c.termination_clause) info.push(`Termination: ${c.termination_clause}`);
          if (c.renewal_terms) info.push(`Renewal: ${c.renewal_terms}`);
        }
      } catch {
        // not JSON, skip
      }
    } else {
      // user messages add context
      info.push(`User said: ${msg.content}`);
    }
  }
  return info.join("\n");
}

/** Extract the latest collected object from conversation messages */
function extractLatestCollected(messages: ChatMessage[]): Record<string, unknown> {
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "assistant") {
      try {
        const parsed = JSON.parse(messages[i].content);
        if (parsed.collected) return parsed.collected;
      } catch {
        // skip
      }
    }
  }
  return {};
}

export const handler: Handlers = {
  async POST(req) {
    try {
      const token = extractToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const rateLimitResponse = rateLimiter.check(
        req,
        req.headers.get("x-forwarded-for") ||
          req.headers.get("cf-connecting-ip") || "anonymous",
      );
      if (rateLimitResponse) return rateLimitResponse;

      const body: DrafterRequest = await req.json();
      const { messages, action } = body;

      if (!Array.isArray(messages) || messages.length === 0) {
        return new Response(
          JSON.stringify({ error: "messages array is required" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // ── Generate action: create the final MOU ──────────────────────
      if (action === "generate") {
        const contextSummary = extractCollectedInfo(messages);
        const collected = extractLatestCollected(messages);
        const lastUserMsg = [...messages].reverse().find((m) => m.role === "user");
        const userPrompt = lastUserMsg?.content || contextSummary;

        const fullPrompt = `Create a production-ready MOU template based on this conversation context:

${contextSummary}

Additional user notes: ${userPrompt}

Generate a complete, professional MOU in valid HTML format with sections for:
1. Title and Parties
2. Purpose and Background
3. Scope of Collaboration
4. Obligations of Each Party
5. Financial Arrangements (if applicable)
6. Intellectual Property
7. Confidentiality
8. Term and Termination
9. Dispute Resolution
10. Governing Law
11. Signatures

Use [PARTY A NAME] and [PARTY B NAME] as placeholders. Output a JSON object with title, description, category, and content_html.`;

        const fallback = {
          title: `MOU — ${contextSummary.slice(0, 60)}`,
          description: `AI-generated MOU based on conversation`,
          category: "Generated",
          content_html: `<h2>Memorandum of Understanding</h2><p>${contextSummary}</p>`,
        };

        try {
          const generated = await generateTemplate(fullPrompt);
          return new Response(
            JSON.stringify({ success: true, template: generated, formData: collected }),
            { headers: { "Content-Type": "application/json" } },
          );
        } catch (err) {
          console.error("[Drafter] Generation failed:", err);
          return new Response(
            JSON.stringify({
              success: true,
              template: fallback,
              formData: collected,
            }),
            { headers: { "Content-Type": "application/json" } },
          );
        }
      }

      // ── Chat action: continue the conversation ─────────────────────
      if (!hasOpenRouterKey()) {
        // Simple rule-based fallback when no AI is configured
        const lastUser = [...messages].reverse().find((m) => m.role === "user");
        const userText = lastUser?.content?.toLowerCase() || "";
        let reply = "";
        let ready = false;

        if (messages.length <= 1) {
          reply = "Hello! I'm your MOU drafting assistant. I'll help you create a professional agreement step by step. What type of partnership or agreement are you looking to draft?";
        } else if (userText.includes("partner") || userText.includes("agreement") || userText.includes("mou")) {
          reply = "Great choice! Who are the two parties entering this agreement? Please provide the names of both organizations or individuals.";
        } else if (userText.includes("tech") || userText.includes("data") || userText.includes("ai") || userText.includes("software")) {
          reply = "A technology partnership sounds excellent. What is the main purpose of this collaboration? What will you be working on together?";
        } else {
          reply = "Thank you for those details. What is the planned duration of this agreement? (e.g., 1 year, 2 years, 3 years)";
          if (messages.length >= 5) ready = true;
        }

        return new Response(
          JSON.stringify({
            reply,
            ready,
            collected: {},
          }),
          { headers: { "Content-Type": "application/json" } },
        );
      }

      // Build messages for the LLM
      const llmMessages = [
        { role: "system" as const, content: SYSTEM_PROMPT },
        ...messages.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.role === "assistant"
            ? (() => {
                try {
                  const parsed = JSON.parse(m.content);
                  return parsed.reply || m.content;
                } catch {
                  return m.content;
                }
              })()
            : m.content,
        })),
      ];

      // Call OpenRouter with free-model rotation
      const fullPrompt = llmMessages.map((m) => {
        if (m.role === "system") return `[System instructions]\n${m.content}`;
        return `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`;
      }).join("\n\n");

      const content = await askOpenRouterText(fullPrompt, {
        temperature: 0.4,
        timeoutMs: 20000,
      });

      // Parse the AI response
      let reply = content;
      let ready = false;
      let collected = {};

      try {
        // Try to extract JSON from the response
        const jsonMatch = content.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          reply = parsed.reply || content;
          ready = Boolean(parsed.ready);
          collected = parsed.collected || {};
        }
      } catch {
        // If JSON parsing fails, use the raw content as the reply
        reply = content;
      }

      return new Response(
        JSON.stringify({ reply, ready, collected }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("[Drafter] Chat error:", err);
      return new Response(
        JSON.stringify({
          reply: "I'm sorry, I encountered an error. Please try again.",
          ready: false,
          collected: {},
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
