import { Handlers } from "$fresh/server.ts";
import { generateTemplate } from "../../../services/templateGenerator.ts";
import { verifyJWT } from "../../../../utils/auth.ts";

function getToken(req: Request): string | null {
  const auth = req.headers.get("Authorization");
  if (auth?.startsWith("Bearer ")) return auth.substring(7);
  const cookies = req.headers.get("cookie") || "";
  const m = cookies.match(/auth_token=([^;]+)/);
  return m ? m[1] : null;
}

export const handler: Handlers = {
  async POST(req) {
    try {
      const token = getToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const { prompt, base_template_id } = await req.json();
      if (!prompt || !prompt.trim()) {
        return new Response("Prompt required", { status: 400 });
      }

      const generated = await generateTemplate(prompt.trim(), base_template_id);
      return new Response(
        JSON.stringify({ success: true, template: generated }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Template generation failed", err);
      return new Response("Internal Error", { status: 500 });
    }
  },
};
