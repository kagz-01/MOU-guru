import { Handlers } from "$fresh/server.ts";
import { createAmendment } from "../../../../../database/models/amendment.ts";
import {
  getAccessibleMOUById,
  updateMOU,
} from "../../../../../database/models/mou.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

export const handler: Handlers = {
  async POST(req, ctx) {
    try {
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;
      if (!token) {
        return new Response(JSON.stringify({ message: "Unauthorized" }), {
          status: 401,
        });
      }

      const user = await verifyJWT(token) as unknown as {
        user_id: number;
        tenant_id?: string;
      };
      if (!user?.user_id) {
        return new Response(JSON.stringify({ message: "Forbidden" }), {
          status: 403,
        });
      }

      const { id } = ctx.params;
      const body = await req.json();
      if (!user.tenant_id) {
        return new Response(
          JSON.stringify({ message: "Tenant context required" }),
          { status: 403 },
        );
      }
      const mou = await getAccessibleMOUById(id, user.tenant_id);
      if (!mou) {
        return new Response(
          JSON.stringify({ message: "MOU not found or access denied" }),
          { status: 404 },
        );
      }

      const nextVersion = (mou.version_no ?? 0) + 1;
      const amendmentNo = nextVersion;
      await createAmendment({
        mou_id: String(mou.mou_id),
        amendment_no: amendmentNo,
        title: body.title || "Version update",
        description: body.description || "Agreement content was updated.",
        effective_date: body.effective_date
          ? new Date(body.effective_date)
          : null,
        proposed_by: String(user.user_id),
        status: "Accepted",
        changes_json: body.changes_json ?? {
          updated_fields: Object.keys(body.changes_json || {}),
        },
      });

      await updateMOU(String(mou.mou_id), {
        version_no: nextVersion,
        status: "Pending Approval",
      });

      return new Response(
        JSON.stringify({
          message: "Amendment recorded",
          version_no: nextVersion,
        }),
        {
          status: 201,
          headers: { "Content-Type": "application/json" },
        },
      );
    } catch (_) {
      const msg = error instanceof Error ? error.message : String(error);
      return new Response(JSON.stringify({ message: msg }), { status: 500 });
    }
  },
};
