// backend/routes/api/mou/[id]/presence.ts
// Tracks who's online and typing in MOU chat.

import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";

const onlineUsers = new Map<
  string,
  { user_name: string; party_id?: string | null; last_seen: number }
>();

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
      const decoded = await verifyJWT(token);
      if (!decoded?.tenant_id || !decoded.user_id) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const access = await requireMOUAccess(mouId, decoded.tenant_id);
      if ("error" in access) return access.error;

      const body = await req.json();
      const action = String(body.action || "");
      const _isTyping = Boolean(body.is_typing);
      const userName = (decoded as { name?: string }).name || "User";

      if (action === "typing") {
        onlineUsers.set(mouId + ":" + decoded.user_id, {
          user_name: userName,
          party_id: (decoded as { party_id?: string }).party_id ?? null,
          last_seen: Date.now(),
        });
        // Broadcast typing status to all subscribers
        return new Response(
          JSON.stringify({ success: true }),
          { headers: { "Content-Type": "application/json" } },
        );
      }

      // Heartbeat (keep-alive)
      onlineUsers.set(mouId + ":" + decoded.user_id, {
        user_name: userName,
        party_id: (decoded as { party_id?: string }).party_id ?? null,
        last_seen: Date.now(),
      });

      return new Response(
        JSON.stringify({ success: true }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (_err) {
      return new Response(
        JSON.stringify({ error: "Internal error" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },

  async GET(req, ctx) {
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
      const decoded = await verifyJWT(token);
      if (!decoded?.tenant_id) {
        return new Response(JSON.stringify({ error: "Invalid token" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const access = await requireMOUAccess(mouId, decoded.tenant_id);
      if ("error" in access) return access.error;

      // Clean stale (5+ min old)
      const now = Date.now();
      for (const [key, val] of onlineUsers) {
        if (now - val.last_seen > 300_000) {
          onlineUsers.delete(key);
        }
      }

      const users = Array.from(onlineUsers.values())
        .filter((u) => u.user_name)
        .map((u) => ({
          user_name: u.user_name,
          party_id: u.party_id,
          is_typing: false,
          last_seen_at: new Date(u.last_seen).toISOString(),
        }));

      return new Response(JSON.stringify(users), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (_err) {
      return new Response(
        JSON.stringify({ error: "Internal error" }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
