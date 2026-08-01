import { Handlers } from "$fresh/server.ts";
import { generateTemplate } from "../../../services/templateGenerator.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import {
  createInMemoryRateLimiter,
  jsonError,
  requirePermission,
} from "../../../../utils/guards.ts";

function getToken(req: Request): string | null {
  const auth = req.headers.get("Authorization");
  if (auth?.startsWith("Bearer ")) return auth.substring(7);
  const cookies = req.headers.get("cookie") || "";
  const m = cookies.match(/auth_token=([^;]+)/);
  return m ? m[1] : null;
}

const generateRateLimiter = createInMemoryRateLimiter({
  windowMs: 60_000,
  maxRequests: 20,
});

export const handler: Handlers = {
  async POST(req) {
    try {
      const token = getToken(req);
      if (!token) return new Response("Unauthorized", { status: 401 });
      const decoded = await verifyJWT(token);
      if (!decoded) return new Response("Unauthorized", { status: 401 });

      const permResponse = requirePermission(
        { role: String(decoded.role ?? "") },
        "synthesis:run",
      );
      if (permResponse) return permResponse;

      const rateLimitResponse = generateRateLimiter.check(
        req,
        req.headers.get("x-forwarded-for") ||
          req.headers.get("cf-connecting-ip") || "anonymous",
      );
      if (rateLimitResponse) return rateLimitResponse;

      const { prompt, base_template_id } = await req.json();
      if (!prompt || !prompt.trim()) {
        return jsonError(400, "invalid_request", "Prompt is required");
      }

      const generated = await generateTemplate(
        prompt.trim(),
        typeof base_template_id === "string" && base_template_id.length > 0
          ? base_template_id
          : undefined,
      );
      return new Response(
        JSON.stringify({ success: true, template: generated }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Template generation failed", err);
      return jsonError(
        500,
        "internal_error",
        err instanceof Error ? err.message : "Template generation failed",
      );
    }
  },
};
