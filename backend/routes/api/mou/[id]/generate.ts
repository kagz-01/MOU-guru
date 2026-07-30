import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

const OPENAI_KEY = Deno.env.get("OPENAI_API_KEY");

function getToken(req: Request): string | null {
  const auth = req.headers.get("Authorization");
  if (auth?.startsWith("Bearer ")) return auth.substring(7);
  const cookies = req.headers.get("cookie") || "";
  const m = cookies.match(/auth_token=([^;]+)/);
  return m ? m[1] : null;
}

const SYSTEM_PROMPT =
  `You are M-Guru, an expert legal document drafter specializing in Memoranda of Understanding (MOUs) under Kenyan and East African law.

Your job is to generate a complete, professional MOU in valid HTML format (using <h2>, <h3>, <p>, <ul>, <li>, <strong> tags).

Structure EVERY MOU with these sections:
1. Title & Parties
2. Purpose & Background
3. Scope of Collaboration
4. Obligations of Each Party
5. Financial Arrangements (if applicable)
6. Intellectual Property
7. Confidentiality
8. Term & Termination
9. Dispute Resolution
10. Governing Law
11. Signatures

Make it professional, legally sound, and specific to the user's description. Use [PARTY A NAME] and [PARTY B NAME] as placeholders. Output ONLY the HTML — no markdown code fences.`;

export const handler: Handlers = {
  async POST(req, _ctx) {
    try {
      const token = getToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { prompt, mouId: _mouId } = await req.json();

      if (!prompt?.trim()) {
        return new Response("Prompt is required", { status: 400 });
      }

      if (!OPENAI_KEY) {
        // Return a realistic placeholder so the editor still works without AI key
        const placeholderHtml = generatePlaceholderMOU(prompt);
        return new Response(
          JSON.stringify({
            success: true,
            content_html: placeholderHtml,
            ai_generated: false,
          }),
          {
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const openaiRes = await fetch(
        "https://api.openai.com/v1/chat/completions",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${OPENAI_KEY}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            max_tokens: 3000,
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: prompt },
            ],
          }),
        },
      );

      if (!openaiRes.ok) {
        const err = await openaiRes.text();
        console.error("OpenAI error:", err);
        const fallbackHtml = generatePlaceholderMOU(prompt);
        return new Response(
          JSON.stringify({
            success: true,
            content_html: fallbackHtml,
            ai_generated: false,
          }),
          {
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const aiData = await openaiRes.json() as {
        choices: { message: { content: string } }[];
      };
      const content_html = aiData.choices[0]?.message?.content ||
        generatePlaceholderMOU(prompt);

      return new Response(
        JSON.stringify({ success: true, content_html, ai_generated: true }),
        {
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (err) {
      console.error("AI generation failed", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};

function generatePlaceholderMOU(prompt: string): string {
  const today = new Date().toLocaleDateString("en-KE", { dateStyle: "long" });
  return `
<h2>MEMORANDUM OF UNDERSTANDING</h2>
<p><strong>Date:</strong> ${today}</p>

<h3>1. PARTIES</h3>
<p>This Memorandum of Understanding ("MOU") is entered into between:</p>
<ul>
  <li><strong>[PARTY A NAME]</strong>, a [organization/individual] incorporated/residing in [Location] ("Party A")</li>
  <li><strong>[PARTY B NAME]</strong>, a [organization/individual] incorporated/residing in [Location] ("Party B")</li>
</ul>
<p><em>Context: ${prompt}</em></p>

<h3>2. PURPOSE</h3>
<p>The Parties wish to set out the terms and conditions of their collaboration as described herein. This MOU is intended to outline the mutual understanding between the Parties regarding their respective roles and responsibilities.</p>

<h3>3. SCOPE OF COLLABORATION</h3>
<p>The collaboration shall cover the following areas:</p>
<ul>
  <li>[Describe key area of collaboration 1]</li>
  <li>[Describe key area of collaboration 2]</li>
  <li>[Describe key area of collaboration 3]</li>
</ul>

<h3>4. OBLIGATIONS OF PARTY A</h3>
<ul>
  <li>[Obligation 1]</li>
  <li>[Obligation 2]</li>
</ul>

<h3>5. OBLIGATIONS OF PARTY B</h3>
<ul>
  <li>[Obligation 1]</li>
  <li>[Obligation 2]</li>
</ul>

<h3>6. FINANCIAL ARRANGEMENTS</h3>
<p>Each Party shall bear its own costs unless otherwise agreed in writing. Any shared financial arrangements shall be documented in a separate schedule to this MOU.</p>

<h3>7. INTELLECTUAL PROPERTY</h3>
<p>Any intellectual property created jointly under this MOU shall be jointly owned by the Parties in equal shares unless otherwise agreed. Pre-existing IP of each Party shall remain the sole property of that Party.</p>

<h3>8. CONFIDENTIALITY</h3>
<p>Each Party agrees to keep confidential all information disclosed by the other Party under or in connection with this MOU and not to disclose such information to any third party without prior written consent.</p>

<h3>9. TERM AND TERMINATION</h3>
<p>This MOU shall commence on the date of signing and remain in force for a period of [X] months/years, unless terminated earlier by either Party upon [30] days' written notice.</p>

<h3>10. DISPUTE RESOLUTION</h3>
<p>Any disputes arising from this MOU shall first be subject to good-faith negotiation. If unresolved within [30] days, the matter shall be referred to mediation under the Kenyan Arbitration Act (Cap. 49).</p>

<h3>11. GOVERNING LAW</h3>
<p>This MOU shall be governed by and construed in accordance with the laws of the Republic of Kenya.</p>

<h3>12. SIGNATURES</h3>
<p>IN WITNESS WHEREOF, the Parties have executed this MOU as of the date first written above.</p>

<p><strong>For and on behalf of [PARTY A NAME]:</strong></p>
<p>Signature: ____________________</p>
<p>Name: ____________________</p>
<p>Title: ____________________</p>
<p>Date: ____________________</p>

<p><strong>For and on behalf of [PARTY B NAME]:</strong></p>
<p>Signature: ____________________</p>
<p>Name: ____________________</p>
<p>Title: ____________________</p>
<p>Date: ____________________</p>
`.trim();
}
