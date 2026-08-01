import { Handlers } from "$fresh/server.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");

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
        "AI follow-up questions require the Gemini integration to be configured. Please ask your administrator to set up the AI integration under Settings.";

      if (GEMINI_API_KEY) {
        const prompt =
          `You are a senior legal advisor specialising in Kenyan contract law and MOUs.

A user is reviewing an AI-generated legal exposure report. Here is the context of the specific item they have questions about:
---
${context}
---

The user asks: "${question}"

Provide a concise, practical, and actionable answer (2-4 sentences). Focus on what they can do to address this, referencing Kenyan legal context where relevant. Do not use markdown formatting.`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.4 },
            }),
          },
        );

        if (res.ok) {
          const json = await res.json();
          const text = json.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) answer = text.trim();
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
