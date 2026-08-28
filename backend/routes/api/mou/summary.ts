import { Handlers } from "$fresh/server.ts";
import { getAccessibleMOUsForTenant } from "../../../../database/models/mou.ts";

export const handler: Handlers = {
  async GET(_req, ctx) {
    // @ts-ignore: DB row typing
    const user = ctx.state.user as { tenant_id?: string } | undefined;
    if (!user || !user.tenant_id) {
      return new Response(JSON.stringify({ total: 0, active: 0, draft: 0 }), {
        status: 200,
      });
    }

    const mous = await getAccessibleMOUsForTenant(user.tenant_id);
    const total = mous.length;
    const active =
      mous.filter((m: Record<string, unknown>) => m.status === "Active").length;
    const draft =
      mous.filter((m: Record<string, unknown>) => m.status === "Draft").length;
    const terminated =
      mous.filter((m: Record<string, unknown>) =>
        m.status === "Terminated" || m.status === "Expired"
      ).length;

    return new Response(
      JSON.stringify({ total, active, draft, terminated }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" },
      },
    );
  },
};
