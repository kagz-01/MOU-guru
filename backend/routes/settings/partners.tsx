import { Handlers, PageProps } from "$fresh/server.ts";
import AppLayout from "../../components/AppLayout.tsx";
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
  total: number;
  organizations: number;
  individuals: number;
  contactCoverage: number;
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

    const parties = await getPartiesByTenant(user.tenant_id) as PartyRow[];
    const organizations =
      parties.filter((party: PartyRow) => party.party_type === "organization")
        .length;
    const individuals =
      parties.filter((party: PartyRow) => party.party_type === "individual")
        .length;
    const contactCoverage =
      parties.filter((party: PartyRow) => party.email || party.address).length;

    return ctx.render({
      parties,
      total: parties.length,
      organizations,
      individuals,
      contactCoverage,
    });
  },
};

export default function PartnerSettings(
  { data, state }: PageProps<PartnersData>,
) {
  const { total, organizations, individuals, contactCoverage } = data;
  const user = (state as { user?: { name: string; role: string } }).user;

  return (
    <AppLayout active="partner_settings" user={user}>
      <div class="min-h-screen p-8 max-w-6xl mx-auto space-y-10 animate-fade-in">
        <header class="space-y-4">
          <p class="text-sm uppercase tracking-[0.32em] text-primary font-semibold">
            Partner Operations
          </p>
          <div class="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <div>
              <h1 class="text-4xl font-serif font-black tracking-tight">
                Partner Settings
              </h1>
              <p class="text-muted-foreground max-w-2xl mt-3">
                Configure partner intake and review workflows. This space is for
                administrative control, while the partner directory is where you
                inspect entity risk and assignment.
              </p>
            </div>
            <a
              href="/parties"
              class="rounded-full bg-primary px-6 py-3 text-sm font-semibold uppercase tracking-[0.28em] text-primary-foreground shadow-lg shadow-primary/10 transition hover:bg-primary/90"
            >
              Open partner directory
            </a>
          </div>
        </header>

        <div class="grid gap-6 md:grid-cols-3">
          <SummaryCard label="Total partners" value={total} />
          <SummaryCard label="Organizations" value={organizations} />
          <SummaryCard label="Individuals" value={individuals} />
        </div>

        <div class="rounded-[2rem] border border-border/40 bg-foreground/5 p-8 shadow-sm">
          <div class="flex items-center justify-between gap-4 mb-6">
            <div>
              <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground">
                Partner data health
              </p>
              <h2 class="text-2xl font-semibold text-foreground mt-2">
                Contact coverage
              </h2>
            </div>
            <div class="text-right">
              <p class="text-3xl font-serif font-black text-primary">
                {contactCoverage}
              </p>
              <p class="text-xs uppercase tracking-[0.3em] text-muted-foreground">
                Partners with contact data
              </p>
            </div>
          </div>
          <p class="text-sm text-muted-foreground leading-relaxed">
            When partner records include email or address data, it becomes
            easier to verify identity, trigger credibility checks, and keep
            stakeholders informed.
          </p>
        </div>

        <div class="grid gap-6 md:grid-cols-2">
          <ActionPanel
            title="Configure partner approval"
            description="Set the criteria that determine when a partner can be added to a protocol."
          />
          <ActionPanel
            title="Enable credibility checks"
            description="Review which partner signals should drive AI alerts and verification workflows."
          />
        </div>
      </div>
    </AppLayout>
  );
}

function SummaryCard({
  label,
  value,
}: {
  label: string;
  value: number;
}) {
  return (
    <div class="rounded-[2rem] border border-border/40 bg-background/90 p-6 shadow-sm hover:border-primary/40 transition">
      <p class="text-xs uppercase tracking-[0.35em] text-muted-foreground mb-3">
        {label}
      </p>
      <p class="text-4xl font-serif font-black text-foreground">{value}</p>
    </div>
  );
}

function ActionPanel(
  { title, description }: { title: string; description: string },
) {
  return (
    <div class="rounded-[2rem] border border-border/40 bg-foreground/5 p-6 shadow-sm transition hover:-translate-y-1 hover:border-primary/40">
      <p class="text-sm uppercase tracking-[0.3em] text-muted-foreground mb-4">
        Settings
      </p>
      <h3 class="text-xl font-semibold text-foreground mb-3">{title}</h3>
      <p class="text-sm text-muted-foreground leading-relaxed">{description}</p>
    </div>
  );
}

{/* aria-label */}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
