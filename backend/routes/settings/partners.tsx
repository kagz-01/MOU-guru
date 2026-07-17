import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../components/AppLayout.tsx";
import { requirePermission } from "../../../utils/guards.ts";
import { getPartiesByTenant } from "../../../database/models/party.ts";
import { verifyJWT } from "../../../utils/auth.ts";

type PartyRow = {
  party_id: string;
  name: string;
  party_type: string | null;
  address: string | null;
  email: string | null;
};

interface PartnersData {
  parties: PartyRow[];
}

export const handler: Handlers<PartnersData> = {
  async GET(req, ctx) {
    const cookies = req.headers.get("cookie") || "";
    const tokenMatch = cookies.match(/auth_token=([^;]+)/);
    const token = tokenMatch ? tokenMatch[1] : null;

    if (!token) return new Response("Unauthorized", { status: 401 });

    const user = await verifyJWT(token) as unknown as {
      tenant_id?: string;
      role?: string;
    } | null;
    if (!user?.tenant_id) return new Response("Unauthorized", { status: 401 });

    const parties = await getPartiesByTenant(user.tenant_id);
    return ctx.render({ parties });
  },
};

export default function PartnerSettings(
  { data, state }: PageProps<PartnersData>,
) {
  const { parties } = data;
  const user = (state as { user?: { name: string; role: string } }).user;

  return (
    <AppLayout active="partner_settings" user={user}>
      <div class="p-8 max-w-6xl mx-auto space-y-10 animate-fade-in">
        <header class="space-y-3">
          <p class="text-sm uppercase tracking-[0.32em] text-primary font-semibold">
            Partner network
          </p>
          <h1 class="text-4xl font-serif font-black tracking-tight">
            Partner Settings
          </h1>
          <p class="text-muted-foreground max-w-2xl">
            Manage partner entities for your tenant and review credibility readiness.
          </p>
        </header>

        <div class="grid grid-cols-1 gap-6">
          {parties.map((party) => (
            <div class="rounded-3xl border border-border bg-background/70 p-6 shadow-sm" key={party.party_id}>
              <div class="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div>
                  <h2 class="text-2xl font-semibold">{party.name}</h2>
                  <p class="text-sm text-muted-foreground mt-1">{party.party_type || "External Entity"}</p>
                </div>
                <div class="text-right">
                  <p class="text-xs uppercase tracking-[0.28em] text-muted-foreground">Address</p>
                  <p class="text-sm mt-1">{party.address || "Not available"}</p>
                </div>
              </div>

              <div class="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div class="rounded-2xl bg-white p-4 border border-border">
                  <p class="text-sm uppercase tracking-[0.24em] text-muted-foreground">Email</p>
                  <p class="mt-2 text-sm">{party.email || "No email"}</p>
                </div>
                <div class="rounded-2xl bg-white p-4 border border-border">
                  <p class="text-sm uppercase tracking-[0.24em] text-muted-foreground">Partner ID</p>
                  <p class="mt-2 text-sm font-mono break-all">{party.party_id}</p>
                </div>
                <div class="rounded-2xl bg-white p-4 border border-border">
                  <p class="text-sm uppercase tracking-[0.24em] text-muted-foreground">Action</p>
                  <a
                    href={`/parties`}
                    class="inline-flex mt-2 items-center gap-2 rounded-full bg-primary/10 px-3 py-2 text-sm font-semibold text-primary hover:bg-primary/20"
                  >
                    View partner directory
                  </a>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </AppLayout>
  );
}
