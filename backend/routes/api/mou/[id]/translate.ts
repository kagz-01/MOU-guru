// backend/routes/api/mou/[id]/translate.ts
// LibreTranslate-based comment translation for multi-party MOUs.
// Translates comment text to the viewer's preferred language.

import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";
import { translateText } from "../../../../../backend/services/translation.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;
      if (!token) {
        return new Response(
          JSON.stringify({ error: "Unauthorized" }),
          { status: 401 },
        );
      }
      const decoded = await verifyJWT(token);
      if (!decoded?.tenant_id) {
        return new Response(
          JSON.stringify({ error: "Invalid token" }),
          { status: 401 },
        );
      }

      const access = await requireMOUAccess(mouId, decoded.tenant_id);
      if ("error" in access) return access.error;

      const body = await req.json();
      const text = String(body.text || "");
      const targetLang = String(body.target_lang || "en");
      const sourceLang = String(body.source_lang || "auto");

      if (!text.trim()) {
        return new Response(
          JSON.stringify({ error: "Text required" }),
          { status: 400 },
        );
      }

      const result = await translateText(text, sourceLang, targetLang);

      return new Response(
        JSON.stringify(result || { translated_text: text }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Translation failed:", err);
      return new Response(
        JSON.stringify({ error: "Translation unavailable" }),
        { status: 503 },
      );
    }
  },
};
