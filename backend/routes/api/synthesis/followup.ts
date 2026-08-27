import { Handlers } from "$fresh/server.ts";
import {
  askOpenRouterText,
  hasOpenRouterKey,
} from "../../../engine/openrouter.ts";

export const handler: Handlers = {
  async POST(req) {
    try {
      const { question, context } = await req.json() as {
        question: string;
        context: string;
      };

      if (!question?.trim()) {
        return new Response(
          JSON.stringify({ error: "Question is required." }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      let answer =
        "AI follow-up questions require an OpenRouter or Ollama integration to be configured. Please ask your administrator to set up the AI integration under Settings.";

      if (hasOpenRouterKey()) {
        const prompt =
          `You are a senior legal advisor specialising in Kenyan contract law and MOUs.

A user is reviewing an AI-generated legal exposure report. Here is the context of the specific item they have questions about:
---
${context}
---

The user asks: "${question}"

Provide a concise, practical, and actionable answer (2-4 sentences). Focus on what they can do to address this, referencing Kenyan legal context where relevant. Do not use markdown formatting.`;

        try {
          answer = await askOpenRouterText(prompt, {
            temperature: 0.4,
            timeoutMs: 15000,
          });
        } catch (err) {
          console.warn(
            "[Synthesis Follow-up] OpenRouter failed:",
            err instanceof Error ? err.message : err,
          );
        }
      }

      return new Response(JSON.stringify({ answer }), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("[Synthesis Follow-up] Error:", err);
      return new Response(
        JSON.stringify({ error: "Failed to process follow-up question." }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
