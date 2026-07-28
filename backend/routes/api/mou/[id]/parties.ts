// routes/api/mou/[id]/parties.ts
import { Handlers } from "$fresh/server.ts";
import {
  addPartyToMOU,
  getPartiesByMOU,
  removePartyFromMOU,
} from "../../../../../database/models/mou_parties.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { requireMOUAccess } from "../../../../../utils/mou_guard.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    const { id } = ctx.params;
    try {
      // Authenticate
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const decoded = await verifyJWT(token) as { tenant_id: string } | null;
      if (!decoded?.tenant_id) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Verify tenant ownership
      const access = await requireMOUAccess(id, decoded.tenant_id);
      if ("error" in access) return access.error;

      const parties = await getPartiesByMOU(id);
      return new Response(JSON.stringify(parties), { status: 200 });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
      });
    }
  },

  async POST(req, ctx) {
    const { id } = ctx.params;
    try {
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) return new Response("Unauthorized", { status: 401 });
      const user = await verifyJWT(token) as unknown as {
        user_id: number;
        role: string;
      };
      if (!user || user.user_id === 0) {
        return new Response("Forbidden", { status: 403 });
      }

      const { party_id, role, approval_role } = await req.json();
      if (!party_id || !role) {
        return new Response("Missing party_id or role", { status: 400 });
      }

      await addPartyToMOU(
        Number(id),
        Number(party_id),
        role,
        String(approval_role || "Participant"),
      );
      return new Response(
        JSON.stringify({ message: "Party added successfully" }),
        { status: 201 },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
      });
    }
  },

  async DELETE(req, ctx) {
    const { id } = ctx.params;
    try {
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) return new Response("Unauthorized", { status: 401 });
      const user = await verifyJWT(token) as unknown as {
        user_id: number;
        role: string;
      };
      if (!user || user.user_id === 0) {
        return new Response("Forbidden", { status: 403 });
      }

      const url = new URL(req.url);
      const party_id = url.searchParams.get("party_id");

      if (!party_id) {
        return new Response("Missing party_id", { status: 400 });
      }

      await removePartyFromMOU(Number(id), Number(party_id));
      return new Response(
        JSON.stringify({ message: "Party removed successfully" }),
        { status: 200 },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(JSON.stringify({ error: msg }), {
        status: 500,
      });
    }
  },
};
