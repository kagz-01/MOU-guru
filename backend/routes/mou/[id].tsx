// routes/mou/[id].tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import { getMOUById, MOU } from "../../../database/models/mou.ts";
import { AuditLog, getAuditTrailForRecord } from "../../../database/models/audit_log.ts";
import AppLayout from "../../../frontend/components/AppLayout.tsx";

import Accordion from "../../../frontend/islands/Accordion.tsx";
import MOUExecution from "../../../frontend/islands/MOUExecution.tsx";
import MouComments from "../../../frontend/islands/MouComments.tsx";
import {
  IconActivity,
  IconDocument,
  IconHandshake,
  IconPaperclip,
  IconTarget,
  IconUsers,
} from "../../../frontend/components/Icons.tsx";

type MOUViewData = {
  mou: MOU;
  auditTrail: AuditLog[];
};

export const handler: Handlers<MOUViewData | null> = {
  async GET(_, ctx) {
    const { id } = ctx.params;
    const mou = await getMOUById(id);
    if (!mou) {
      return ctx.renderNotFound();
    }
    const rawTrail = await getAuditTrailForRecord("mous", id);
    // Serialize Date objects to ISO strings so the island receives plain JSON
    const auditTrail = rawTrail.map((entry: AuditLog) => ({
      ...entry,
      created_at: entry.created_at instanceof Date
        ? entry.created_at.toISOString()
        : entry.created_at,
    }));

    return ctx.render({ mou, auditTrail });
  },
};

export default function MOUView({ data, state }: PageProps<MOUViewData>) {
  if (!data) return <div>MOU Not found</div>;
  const { mou, auditTrail } = data;

  const statusColors: Record<string, string> = {
    "Draft": "status-draft",
    "Active": "status-active",
    "Pending Approval": "status-pending-approval",
    "Expired": "status-expired",
    "Terminated": "status-terminated",
    "Renewed": "status-renewed",
  };

  const badgeClass = statusColors[mou.status] || "status-draft";

  const renderEnforceabilityBadge = (isBinding: boolean) => {
    return (
      <span
        class={`text-[9px] font-black uppercase tracking-widest px-2 py-0.5 border ${
          isBinding
            ? "bg-rose-600 text-white border-rose-600 animate-pulse"
            : "bg-secondary text-muted-foreground border-border"
        }`}
      >
        {isBinding ? "🔒 BINDING OBLIGATION" : "📄 NON-BINDING INTENT"}
      </span>
    );
  };

  const isDescBinding = mou.binding_metadata?.description === true;
  const isGovLawBinding = mou.binding_metadata?.governing_law === true;
  const isIpBinding = mou.binding_metadata?.ip_terms === true;
  const isRenewalBinding = mou.binding_metadata?.renewal_terms === true;
  const isTerminationBinding =
    mou.binding_metadata?.termination_clause === true;

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="mous"
    >
      <div class="max-w-7xl mx-auto py-8 space-y-12">
        {/* Typographic Brutalist Header */}
        <div class="flex flex-col md:flex-row md:items-end justify-between gap-8 animate-fade-in border-b-4 border-foreground pb-8">
          <div>
            <a
              href="/dashboard"
              class="text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors mb-4 block"
            >
              ← Return to Base
            </a>
            <div class="flex items-center gap-4 mb-6">
              <span class={`status-badge ${badgeClass}`}>
                {mou.status}
              </span>
              <span class="text-xs font-black font-mono text-muted-foreground uppercase tracking-widest bg-muted px-2 py-1 border border-border">
                REF // {mou.reference_no}
              </span>
            </div>
            <h1 class="text-5xl md:text-7xl font-extrabold font-serif tracking-tighter uppercase leading-none max-w-4xl">
              {mou.title}
            </h1>
          </div>

          <div class="flex gap-4 shrink-0">
            <a
              href={`/mou/${mou.mou_id}/edit`}
              class="btn-outline text-center"
            >
              Edit Specs
            </a>
          </div>
        </div>

        {/* Dense Asymmetric Grid */}
        <div class="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Metadata / Ops Column (25%) */}
          <div
            class="lg:col-span-1 space-y-8 animate-slide-up bg-muted p-8 border-2 border-border"
            style={{ animationDelay: "100ms" }}
          >
            <div class="space-y-6">
              <h3 class="font-bold text-sm uppercase tracking-widest border-b-2 border-border pb-2 flex items-center justify-between">
                <span>Timeline</span>
                <IconActivity class="w-4 h-4" />
              </h3>
              <div class="space-y-4">
                <div>
                  <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-1">
                    Initiation
                  </p>
                  <p class="font-medium font-serif text-lg">
                    {new Date(mou.start_date).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <div>
                  <p class="text-[10px] font-black uppercase tracking-widest text-rose-500 mb-1">
                    Conclusion
                  </p>
                  <p class="font-medium font-serif text-lg text-rose-400">
                    {new Date(mou.end_date).toLocaleDateString(undefined, {
                      year: "numeric",
                      month: "long",
                      day: "numeric",
                    })}
                  </p>
                </div>
              </div>
            </div>

            <div class="space-y-6 pt-4">
              <h3 class="font-bold text-sm uppercase tracking-widest border-b-2 border-border pb-2 flex items-center justify-between">
                <span>Directives</span>
                <IconDocument class="w-4 h-4" />
              </h3>
              <div class="flex flex-col gap-3">
                <a
                  href={`/mou/${mou.mou_id}/parties`}
                  class="flex items-center justify-between p-4 bg-background border-2 border-border hover:border-primary hover:text-primary transition-all group"
                >
                  <span class="text-xs font-bold uppercase tracking-widest">
                    Parties
                  </span>
                  <IconUsers class="w-5 h-5 group-hover:-translate-y-1 transition-transform" />
                </a>
                <a
                  href={`/mou/${mou.mou_id}/milestones`}
                  class="flex items-center justify-between p-4 bg-background border-2 border-border hover:border-primary hover:text-primary transition-all group"
                >
                  <span class="text-xs font-bold uppercase tracking-widest">
                    Milestones
                  </span>
                  <IconTarget class="w-5 h-5 group-hover:-translate-y-1 transition-transform" />
                </a>
                <a
                  href={`/mou/${mou.mou_id}/attachments`}
                  class="flex items-center justify-between p-4 bg-background border-2 border-border hover:border-primary hover:text-primary transition-all group"
                >
                  <span class="text-xs font-bold uppercase tracking-widest">
                    Assets
                  </span>
                  <IconPaperclip class="w-5 h-5 group-hover:-translate-y-1 transition-transform" />
                </a>
              </div>
            </div>
          </div>

          {/* Main Content Column (75%) */}
          <div
            class="lg:col-span-3 space-y-8 animate-slide-up"
            style={{ animationDelay: "200ms" }}
          >
            {/* Clause Card: Overview */}
            <div
              class={`p-8 md:p-12 mb-8 border-4 transition-colors ${
                isDescBinding
                  ? "border-rose-600 bg-rose-950/10 text-white"
                  : "border-foreground bg-black/40 text-white"
              }`}
            >
              <div class="flex justify-between items-center mb-6 border-b border-border pb-3">
                <h2 class="text-xs font-black uppercase tracking-widest text-muted-foreground border-l-4 border-primary pl-4">
                  Primary Overview
                </h2>
                {renderEnforceabilityBadge(isDescBinding)}
              </div>
              <p class="text-xl md:text-2xl font-serif leading-relaxed text-balance">
                {mou.description ||
                  "No strategic overview provided for this documentation."}
              </p>
            </div>

            {/* Accordion Sections with Enforceability Indicators */}
            <div class="space-y-2">
              <h2 class="text-2xl font-black font-serif uppercase tracking-tighter mb-6 flex items-center justify-between border-b-4 border-foreground pb-2">
                <span>Legal Parameters</span>
                <IconHandshake class="w-6 h-6" />
              </h2>

              <Accordion
                title="Jurisdiction & Clearance"
                defaultOpen
              >
                <div
                  class={`p-6 border-2 my-2 ${
                    isGovLawBinding
                      ? "border-rose-600 bg-rose-500/5"
                      : "border-border"
                  }`}
                >
                  <div class="flex justify-between items-start gap-4 mb-4">
                    <div>
                      <strong class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        Governing Law
                      </strong>
                    </div>
                    {renderEnforceabilityBadge(isGovLawBinding)}
                  </div>
                  <p class="font-serif text-lg">
                    {mou.governing_law || "Not specified."}
                  </p>
                </div>

                <div class="p-6 border-2 my-2 border-border">
                  <strong class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-3">
                    Clearance Level
                  </strong>
                  <div>
                    {mou.confidentiality_level === 'confidential' || mou.confidentiality_level === 'secret'
                      ? (
                        <span class="px-3 py-1 font-serif text-rose-500 border border-current">
                          Level: RESTRICTED
                        </span>
                      )
                      : (
                        <span class="px-3 py-1 font-serif text-emerald-500 border border-current">
                          Level: UNCLASSIFIED
                        </span>
                      )}
                  </div>
                </div>
              </Accordion>

              <Accordion title="Intellectual Property Distribution">
                <div
                  class={`p-6 border-2 my-2 ${
                    isIpBinding
                      ? "border-rose-600 bg-rose-500/5"
                      : "border-border"
                  }`}
                >
                  <div class="flex justify-between items-start gap-4 mb-4">
                    <div>
                      <strong class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        Ownership Protocols
                      </strong>
                    </div>
                    {renderEnforceabilityBadge(isIpBinding)}
                  </div>
                  <p class="whitespace-pre-wrap font-serif text-lg leading-relaxed pl-2">
                    {mou.ip_terms ||
                      "Standard IP execution terms apply. Zero deviations authorized."}
                  </p>
                </div>
              </Accordion>

              <Accordion title="Termination Protocols">
                <div class="grid md:grid-cols-2 gap-6 my-2">
                  <div
                    class={`p-6 border-2 ${
                      isRenewalBinding
                        ? "border-rose-600 bg-rose-500/5"
                        : "border-border"
                    }`}
                  >
                    <div class="flex justify-between items-start gap-4 mb-4">
                      <strong class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        Renewal Conditions
                      </strong>
                      {renderEnforceabilityBadge(isRenewalBinding)}
                    </div>
                    <p class="font-serif">
                      {mou.renewal_terms || "Unspecified."}
                    </p>
                  </div>

                  <div
                    class={`p-6 border-2 ${
                      isTerminationBinding
                        ? "border-rose-600 bg-rose-950/20"
                        : "border-border bg-rose-950/5"
                    }`}
                  >
                    <div class="flex justify-between items-start gap-4 mb-4">
                      <strong class="block text-[10px] font-black uppercase tracking-widest text-rose-500">
                        Termination Trigger
                      </strong>
                      {renderEnforceabilityBadge(isTerminationBinding)}
                    </div>
                    <p class="font-serif text-rose-200">
                      {mou.termination_clause || "Unspecified."}
                    </p>
                  </div>
                </div>
              </Accordion>
            </div>
          </div>
        </div>

        <MOUExecution
          mouId={mou.mou_id}
          _referenceNo={mou.reference_no}
          initialStatus={mou.status}
          bindingMetadata={(mou.binding_metadata as Record<string, boolean>) || {}}
          clauses={{
            description: mou.description || "",
            governing_law: mou.governing_law || "",
            ip_terms: mou.ip_terms || "",
            renewal_terms: mou.renewal_terms || "",
            termination_clause: mou.termination_clause || "",
          }}
          // deno-lint-ignore no-explicit-any
          initialAuditLogs={auditTrail as any}
        />

        {/* Lightweight Collaboration Hub */}
        <MouComments mouId={mou.mou_id} currentUserId={(state.user as { id?: string })?.id} />
      </div>
    </AppLayout>
  );
}

