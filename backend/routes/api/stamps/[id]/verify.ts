import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import {
  getStampByMou,
  verifyStamp as markStampVerified,
} from "../../../../../database/models/stamp.ts";
import { getActiveStampProvider } from "../../../../services/stamp.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    const { id: mouId } = ctx.params;
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const decoded = await verifyJWT(token) as {
        user_id: string;
        tenant_id: string;
      } | null;
      if (!decoded) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const stamp = await getStampByMou(mouId);
      if (!stamp) {
        return new Response(
          JSON.stringify({ error: "No stamp found for this agreement" }),
          {
            status: 404,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const provider = await getActiveStampProvider(decoded.tenant_id);
      const result = await provider.verifyStamp(String(stamp.stamp_id));

      if (result.verified) {
        await markStampVerified(String(stamp.stamp_id), result.metadata);
      }

      return new Response(
        JSON.stringify({
          success: true,
          verified: result.verified,
          metadata: result.metadata,
          error: result.error,
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Stamp verification failed:", err);
      return new Response(JSON.stringify({ error: "Verification failed" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
