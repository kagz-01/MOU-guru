import { Handlers } from "$fresh/server.ts";
import { getAccessibleMOUById } from "../../../../../database/models/mou.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { getAuditTrailForRecord } from "../../../../../database/models/audit_log.ts";
import { getContactByEmail } from "../../../../../database/models/contact.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";

export const handler: Handlers = {
  async GET(req, ctx) {
    try {
      const { id } = ctx.params;
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      const user = token ? await verifyJWT(token) as unknown as { tenant_id?: string; email?: string; user_id?: string } : undefined;

      const tenantId = user?.tenant_id;
      const mou = tenantId
        ? await getAccessibleMOUById(id, tenantId)
        : await getAccessibleMOUById(id, "");

      if (!mou) {
        return new Response(JSON.stringify({ message: "MOU not found or access denied" }), { status: 404 });
      }

      const parties = await getPartiesByMOU(id);
      const auditLogs = await getAuditTrailForRecord(id, "mou");

      const contact = user?.email ? await getContactByEmail(user.email) : null;
      const currentUserPartyId = contact?.party_id ?? null;

      return new Response(JSON.stringify({
        mou,
        parties,
        audit_logs: auditLogs,
        current_user_party_id: currentUserPartyId,
      }), { status: 200, headers: { "Content-Type": "application/json" } });
    } catch (err) {
      return new Response(JSON.stringify({ message: err instanceof Error ? err.message : "Failed to refresh mou" }), { status: 500 });
    }
  },
};
