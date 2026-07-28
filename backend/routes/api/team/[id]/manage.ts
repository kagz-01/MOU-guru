import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import {
  deactivateUser,
  getUserById,
  updateUser,
} from "../../../../../database/models/user.ts";

export const handler: Handlers = {
  async PATCH(req, ctx) {
    const { id: userId } = ctx.params;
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
        role: string;
        tenant_id: string;
      } | null;
      if (!decoded) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Only admins can manage team
      if (!["admin", "superadmin"].includes(decoded.role)) {
        return new Response(
          JSON.stringify({ error: "Only admins can manage team members" }),
          {
            status: 403,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const targetUser = await getUserById(userId, decoded.tenant_id);
      if (!targetUser) {
        return new Response(JSON.stringify({ error: "User not found" }), {
          status: 404,
          headers: { "Content-Type": "application/json" },
        });
      }

      // Prevent self-demotion
      if (userId === decoded.user_id) {
        return new Response(
          JSON.stringify({ error: "Cannot modify your own account" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const body = await req.json();

      // Handle deactivation
      if (body.action === "deactivate") {
        await deactivateUser(userId);
        return new Response(
          JSON.stringify({ success: true, message: "User deactivated" }),
          { headers: { "Content-Type": "application/json" } },
        );
      }

      // Handle role change
      if (body.role) {
        const validRoles = ["admin", "editor", "viewer", "signatory"];
        if (!validRoles.includes(body.role)) {
          return new Response(JSON.stringify({ error: "Invalid role" }), {
            status: 400,
            headers: { "Content-Type": "application/json" },
          });
        }

        // Prevent changing superadmin's role
        if (targetUser.role === "superadmin") {
          return new Response(
            JSON.stringify({ error: "Cannot change superadmin role" }),
            {
              status: 403,
              headers: { "Content-Type": "application/json" },
            },
          );
        }

        const updated = await updateUser(userId, {
          role: body.role as "admin" | "editor" | "viewer" | "signatory",
        });
        return new Response(
          JSON.stringify({ success: true, user: updated }),
          { headers: { "Content-Type": "application/json" } },
        );
      }

      return new Response(JSON.stringify({ error: "Invalid request body" }), {
        status: 400,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("Team management error:", err);
      return new Response(JSON.stringify({ error: "Internal error" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
