// routes/api/mou/[id]/delete.ts
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { deleteMOU, getMOUById } from "../../../../../database/models/mou.ts";
import { createAuditLog } from "../../../../../database/models/audit_log.ts";

export const handler: Handlers = {
  async DELETE(req, ctx) {
    const { id } = ctx.params;
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(
          JSON.stringify({ error: "Unauthorized" }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }

      const payload = await verifyJWT(token) as unknown as {
        user_id: string;
        tenant_id: string;
        role: string;
      };
      if (!payload || !payload.user_id) {
        return new Response(
          JSON.stringify({ error: "Forbidden" }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      // Only admins can delete MOUs
      if (!["admin", "superadmin"].includes(payload.role)) {
        return new Response(
          JSON.stringify({ error: "Only admins can delete agreements" }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      // Verify MOU exists and is in Draft status
      const mou = await getMOUById(id, payload.tenant_id);
      if (!mou) {
        return new Response(
          JSON.stringify({ error: "Agreement not found" }),
          { status: 404, headers: { "Content-Type": "application/json" } },
        );
      }

      if (mou.status !== "Draft") {
        return new Response(
          JSON.stringify({
            error: "Cannot delete non-draft agreement",
            message:
              `This agreement is ${mou.status}. Only draft agreements can be deleted.`,
          }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      // Capture old values for audit before deletion
      const oldValues = {
        reference_no: mou.reference_no,
        title: mou.title,
        status: mou.status,
        tenant_id: mou.tenant_id,
      };

      // Delete the MOU (cascade handles related tables)
      const deleted = await deleteMOU(id, payload.tenant_id);
      if (!deleted) {
        return new Response(
          JSON.stringify({ error: "Failed to delete agreement" }),
          { status: 500, headers: { "Content-Type": "application/json" } },
        );
      }

      // Audit log
      await createAuditLog({
        mou_id: id,
        user_id: payload.user_id,
        action: "delete",
        entity_type: "mou",
        entity_id: id,
        old_values: oldValues,
        new_values: null,
        ip_address: req.headers.get("x-forwarded-for"),
        user_agent: req.headers.get("user-agent"),
        payload_hash: null,
        previous_hash: null,
      }).catch(() => {});

      return new Response(
        JSON.stringify({ success: true, message: "Agreement deleted" }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      return new Response(
        JSON.stringify({ error: msg }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
