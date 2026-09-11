import { Handlers, PageProps } from "$fresh/server.ts";
import {
  getAccessibleMOUById,
  getMOUById,
  MOU,
} from "../../../database/models/mou.ts";
import {
  getCompletionStats,
  getObligationsByMOU,
  Obligation,
} from "../../../database/models/obligation.ts";
import {
  getPartiesByMOU,
  MOUPartyDetail,
} from "../../../database/models/mou_parties.ts";
import { getContactByEmail } from "../../../database/models/contact.ts";
import { getAuditTrailForRecord } from "../../../database/models/audit_log.ts";
import {
  getInviteByToken,
  markInviteStatus,
} from "../../../database/models/invite_tokens.ts";
import { addPartyToMOU } from "../../../database/models/mou_parties.ts";
import { execute, queryObject } from "../../../database/connection.ts";
import { getExperienceStateByMOU } from "../../../database/models/experience.ts";
import {
  checkMouPaymentStatus,
  getLatestPaymentForMou,
} from "../../../database/models/mpesa_payment.ts";
import {
  getStampByMou,
  type MOUStamp,
} from "../../../database/models/stamp.ts";
import AppLayout from "../../islands/AppLayout.tsx";
import MouPageTabs from "../../components/MouPageTabs.tsx";
import ExperienceRefreshIsland from "../../islands/ExperienceRefreshIsland.tsx";
import { DisputeSimulation } from "../../../database/models/engine_views.ts";
import {
  ExperienceProfile,
  generateExperienceProfile,
} from "../../engine/experience.ts";
import MOUExecution from "../../islands/MOUExecution.tsx";
import DisputeSimulationPanel from "../../islands/DisputeSimulationPanel.tsx";
import AmendmentManager from "../../islands/AmendmentManager.tsx";
import {
  Amendment,
  getAmendmentsByMOU,
} from "../../../database/models/amendment.ts";
import ObligationTracker from "../../islands/ObligationTracker.tsx";

type MOUViewData = {
  mou: MOU;
  obligations: Obligation[];
  parties: MOUPartyDetail[];
  stats: Awaited<ReturnType<typeof getCompletionStats>>;
  simulations: DisputeSimulation[];
  amendments: Awaited<ReturnType<typeof getAmendmentsByMOU>>;
  experience: ExperienceProfile;
  auditLogs: Awaited<ReturnType<typeof getAuditTrailForRecord>>;
  currentUserPartyId?: string;
  latestPayment: Awaited<ReturnType<typeof getLatestPaymentForMou>>;
  paymentStatus: {
    isPaid: boolean;
    requiresPayment: boolean;
    payment?: unknown;
  };
  stamp: MOUStamp | null;
  partnerMOUs: {
    mou_id: string;
    reference_no: string;
    title: string;
    status: string;
    start_date: string;
    end_date: string;
    party_names: string[];
  }[];
};

export const handler: Handlers<
  MOUViewData | null,
  { user?: { email?: string; tenant_id?: string; role?: string } }
> = {
  async GET(req, ctx) {
    const { id } = ctx.params;
    const url = new URL(req.url);
    const inviteToken = url.searchParams.get("invite_token");
    const user = ctx.state.user;

    // ── Invite Token Handling ──────────────────────────────────────────────────
    if (inviteToken) {
      if (!user) {
        // Not logged in → redirect to signup, preserving the full URL as the redirect target
        const redirectUrl = encodeURIComponent(
          `/mou/${id}?invite_token=${inviteToken}`,
        );
        return new Response("", {
          status: 302,
          headers: { Location: `/signup?redirect=${redirectUrl}` },
        });
      }

      // Logged in → attempt to auto-accept the invite
      try {
        const invite = await getInviteByToken(inviteToken);
        if (
          invite &&
          invite.mou_id === id &&
          invite.status !== "accepted" &&
          (!invite.expires_at || new Date(invite.expires_at) > new Date())
        ) {
          const userEmail = (user as { email?: string }).email;
          if (userEmail) {
            // Ensure contact exists and party is bound
            await execute(
              `INSERT INTO contacts (party_id, fullname, email)
               VALUES ($1, $2, $3)
               ON CONFLICT (email) DO NOTHING`,
              [invite.party_id, userEmail, userEmail],
            ).catch(() => {});
            await addPartyToMOU(
              id,
              invite.party_id,
              "Counterparty",
              "Participant",
            ).catch(() => {});
            await markInviteStatus(inviteToken, "accepted");
          }
        }
      } catch (_) {
        // Non-fatal: log and continue to render the MOU page
      }

      // Clean the invite_token from the URL after processing
      return new Response("", {
        status: 302,
        headers: { Location: `/mou/${id}` },
      });
    }
    // ──────────────────────────────────────────────────────────────────────────
    const tenantId = user?.tenant_id;
    const mou = tenantId
      ? await getAccessibleMOUById(id, tenantId)
      : await getMOUById(id);
    if (!mou) {
      return ctx.renderNotFound();
    }

    const obligations = await getObligationsByMOU(id);
    const stats = await getCompletionStats(id);
    const parties = await getPartiesByMOU(id);
    const stateUser = ctx.state as {
      user?: { email?: string; tenant_id?: string; role?: string };
    };
    const contact = stateUser.user?.email
      ? await getContactByEmail(stateUser.user.email)
      : null;
    const currentUserPartyId = contact?.party_id
      ? String(contact.party_id)
      : undefined;
    const auditLogs = await getAuditTrailForRecord(id, "mou");
    const latestPayment = await getLatestPaymentForMou(id);
    const paymentStatus = tenantId
      ? await checkMouPaymentStatus(id, tenantId)
      : { isPaid: true, requiresPayment: false };
    const stamp = await getStampByMou(id);

    // Fetch any AI dispute simulations generated by the RiskAssessor agent for this MOU
    const simulations = await queryObject<DisputeSimulation>(
      `SELECT * FROM dispute_simulations WHERE mou_id = $1 ORDER BY created_at DESC`,
      [id],
    );

    const amendments = await getAmendmentsByMOU(id);

    // Fetch partner relationship history (other MOUs with same parties)
    const partnerMOUs = await queryObject<{
      mou_id: string;
      reference_no: string;
      title: string;
      status: string;
      start_date: string;
      end_date: string;
      party_names: string[];
    }>(
      `SELECT m.mou_id, m.reference_no, m.title, m.status, m.start_date::text, m.end_date::text,
              array_agg(DISTINCT p.name) as party_names
       FROM mous m
       JOIN mou_parties mp2 ON mp2.mou_id = m.mou_id
       JOIN parties p ON p.party_id = mp2.party_id
       WHERE mp2.party_id IN (
         SELECT party_id FROM mou_parties WHERE mou_id = $1
       )
       AND m.mou_id != $1
       GROUP BY m.mou_id, m.reference_no, m.title, m.status, m.start_date, m.end_date
       ORDER BY m.start_date::text DESC
       LIMIT 10`,
      [id],
    );

    const persistedExperience = await getExperienceStateByMOU(id);
    const rawExperience = persistedExperience
      ? (persistedExperience as unknown as ExperienceProfile)
      : await generateExperienceProfile({
        mou,
        obligations,
        parties,
        simulations,
        currentUserRole: (ctx.state.user as { role: string } | undefined)?.role,
        recentActivity: [],
      });
    const experience = {
      ...rawExperience,
      workflowTiles: rawExperience?.workflowTiles ?? [],
      workflowFocus: rawExperience?.workflowFocus ?? "",
    };

    return ctx.render({
      mou,
      obligations,
      stats,
      simulations,
      amendments,
      parties,
      experience,
      auditLogs,
      currentUserPartyId,
      latestPayment,
      paymentStatus,
      stamp,
      partnerMOUs: partnerMOUs || [],
    });
  },
};

export default function MOUOperativeDossier(
  { data, state }: PageProps<MOUViewData>,
) {
  if (!data) return <div class="p-8 text-foreground">Agreement not found</div>;
  const {
    mou,
    obligations,
    stats,
    simulations,
    amendments,
    parties,
    experience,
    auditLogs,
    currentUserPartyId,
    latestPayment,
    paymentStatus,
    stamp,
    partnerMOUs,
  } = data;

  // Calculate days until expiration
  const daysUntilExpiry = Math.ceil(
    (new Date(mou.end_date).getTime() - Date.now()) / (1000 * 60 * 60 * 24),
  );
  const isExpiringSoon = daysUntilExpiry > 0 && daysUntilExpiry <= 30;

  const completedObligations =
    obligations.filter((obs) => obs.status === "Completed").length;
  const dueSoonCount = obligations.filter((obs) => {
    const due = new Date(obs.due_date).getTime();
    const now = Date.now();
    return due >= now && due <= now + 1000 * 60 * 60 * 24 * 30;
  }).length;
  const overdueCount = obligations.filter((obs) => {
    const due = new Date(obs.due_date).getTime();
    return obs.status !== "Completed" && due < Date.now();
  }).length;

  const signedState = mou.signed_state;
  const partySignatureSummaries = new Map<string, {
    partyName: string;
    partyRole: string;
    signedCount: number;
    latestSignature: string | null;
    metadata: Record<string, unknown> | null;
  }>();

  for (const party of parties) {
    partySignatureSummaries.set(String(party.party_id), {
      partyName: party.name,
      partyRole: party.role,
      signedCount: 0,
      latestSignature: null,
      metadata: null,
    });
  }

  for (const signature of signedState?.parties ?? []) {
    const partyId = String(signature.party_id);
    const existing = partySignatureSummaries.get(partyId) ?? {
      partyName: signature.name,
      partyRole: signature.role,
      signedCount: 0,
      latestSignature: null,
      metadata: null,
    };
    existing.signedCount += 1;
    if (
      !existing.latestSignature ||
      signature.signed_at > existing.latestSignature
    ) {
      existing.latestSignature = signature.signed_at;
    }
    existing.metadata = signature.signature_metadata ?? existing.metadata;
    partySignatureSummaries.set(partyId, existing);
  }

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="mous"
    >
      <div class="fixed inset-0 overflow-hidden pointer-events-none z-0">
        <div class="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/20 blur-[120px] rounded-full mix-blend-screen opacity-50" />
        <div class="absolute bottom-[-10%] right-[-5%] w-[35%] h-[35%] bg-accent/20 blur-[120px] rounded-full mix-blend-screen opacity-50" />
      </div>

      <div class="bg-transparent text-foreground p-4 md:p-8 relative z-10">
        {/* Navigation Breadcrumb */}
        <div class="mb-6">
          <div class="mb-4 flex items-center gap-3">
            <a
              href="/dashboard"
              class="text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors flex items-center gap-2"
            >
              <svg
                class="w-4 h-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M10 19l-7-7m0 0l7-7m-7 7h18"
                />
              </svg>
              Agreement Directory
            </a>
            <span class="text-muted-foreground/50">/</span>
            <span class="text-xs font-mono text-primary uppercase tracking-widest bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
              {mou.reference_no}
            </span>
          </div>

          <MouPageTabs
            mouId={`${mou.mou_id}`}
            active="Overview"
            counts={{
              dueSoon: dueSoonCount,
              overdue: overdueCount,
              parties: parties.length,
            }}
          />
          <script src="/scroll-handler.js" />
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* ── Main Column ── */}
          <div class="xl:col-span-2 space-y-8">
            {/* Liquid Glass Header Dossier */}
            <header class="relative overflow-hidden p-8 md:p-12 rounded-[2rem] glass-card border border-border/30 shadow-2xl group">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-50 group-hover:opacity-100 transition-opacity duration-700">
              </div>
              <div class="absolute -top-32 -right-32 w-96 h-96 bg-primary/10 rounded-full blur-[100px] pointer-events-none">
              </div>

              <div class="relative z-10 flex flex-col lg:flex-row justify-between gap-8">
                <div class="flex-1">
                  <div class="flex items-center gap-3 mb-6">
                    <span
                      class={`inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border ${
                        mou.status === "Active"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : mou.status === "Draft"
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                      }`}
                    >
                      {mou.status === "Active" && (
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                      )}
                      {mou.status}
                    </span>
                    {isExpiringSoon && (
                      <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest bg-amber-500/10 text-amber-400 border border-amber-500/20">
                        Expiring in {daysUntilExpiry} days
                      </span>
                    )}
                  </div>

                  {/* Lifecycle Stepper */}
                  {(() => {
                    const steps = [
                      "Draft",
                      "Pending Approval",
                      "Active",
                      "Completed",
                    ];
                    const statusOrder: Record<string, number> = {
                      "Draft": 0,
                      "Pending Approval": 1,
                      "Active": 2,
                      "Terminated": 3,
                      "Expired": 2,
                      "Renewed": 2,
                    };
                    const currentIdx = statusOrder[mou.status ?? "Draft"] ?? 0;
                    return (
                      <div class="flex items-center gap-1 mb-6">
                        {steps.map((step, i) => {
                          const isActive = i === currentIdx;
                          const isDone = i < currentIdx;
                          return (
                            <div key={step} class="flex items-center gap-1">
                              <div
                                class={`flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-bold uppercase tracking-wider transition-all ${
                                  isActive
                                    ? "bg-primary/15 text-primary border border-primary/30"
                                    : isDone
                                    ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20"
                                    : "bg-background/50 text-muted-foreground/50 border border-border/20"
                                }`}
                              >
                                {isDone ? "✓" : ""}
                                {step}
                              </div>
                              {i < steps.length - 1 && (
                                <div
                                  class={`w-4 h-px ${
                                    isDone
                                      ? "bg-emerald-500/30"
                                      : "bg-border/30"
                                  }`}
                                />
                              )}
                            </div>
                          );
                        })}
                      </div>
                    );
                  })()}

                  <h1 class="text-2xl sm:text-xl sm:text-lg sm:text-xl md:text-2xl font-serif font-black text-foreground tracking-tight mb-4">
                    {mou.title}
                  </h1>
                  <p class="text-lg text-muted-foreground max-w-2xl leading-relaxed mb-8">
                    {mou.description ||
                      "No strategic overview provided for this documentation."}
                  </p>

                  <div class="flex flex-wrap items-center gap-3">
                    <a
                      href={`/api/mou/${mou.mou_id}/export`}
                      download
                      class="flex items-center gap-2 px-6 py-3 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary hover:text-primary-foreground font-black text-xs uppercase tracking-wider transition-all shadow-lg shadow-primary/5"
                    >
                      <svg
                        class="w-4 h-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width="2"
                          d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                        />
                      </svg>
                      Export PDF
                    </a>

                    {mou.is_finalized && mou.blockchain_tx_hash && (
                      <div
                        class="flex items-center gap-3 px-5 py-2.5 rounded-full bg-background/50 border border-border/30 backdrop-blur-sm"
                        title="Immutable Ledger State"
                      >
                        <div class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse">
                        </div>
                        <span class="text-xs font-mono text-muted-foreground truncate max-w-[150px]">
                          {mou.blockchain_tx_hash}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div class="flex flex-col gap-4 lg:w-72 shrink-0">
                  <div class="glass-card rounded-3xl p-6 border border-border/30 relative overflow-hidden group-hover:border-primary/20 transition-colors">
                    <div class="absolute inset-0 bg-primary/5 opacity-0 group-hover:opacity-100 transition-opacity">
                    </div>
                    <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4 relative z-10">
                      Agreement Health
                    </p>
                    <div class="flex items-end gap-2 mb-3 relative z-10">
                      <span class="text-5xl font-serif font-black text-foreground leading-none">
                        {stats?.completion_percentage || 0}
                      </span>
                      <span class="text-xl text-primary font-bold mb-1">%</span>
                    </div>
                    <div class="h-1.5 w-full bg-background/50 rounded-full overflow-hidden relative z-10">
                      <div
                        class="h-full bg-gradient-to-r from-primary to-primary/60 rounded-full"
                        style={{
                          width: `${stats?.completion_percentage || 0}%`,
                        }}
                      >
                      </div>
                    </div>
                  </div>

                  <div class="grid grid-cols-2 gap-4">
                    <div class="glass-card rounded-2xl p-4 border border-border/30">
                      <p class="text-2xl font-serif font-black text-foreground">
                        {obligations.length}
                      </p>
                      <p class="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
                        Obligations
                      </p>
                    </div>
                    <div class="glass-card rounded-2xl p-4 border border-border/30">
                      <p class="text-2xl font-serif font-black text-foreground">
                        {parties.length}
                      </p>
                      <p class="text-[9px] uppercase tracking-widest text-muted-foreground mt-1">
                        Parties
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </header>

            <section class="glass-card rounded-[2rem] p-6 border border-border/40">
              <div class="flex items-center justify-between gap-4 mb-4">
                <div>
                  <p class="text-xs uppercase tracking-widest text-muted-foreground">
                    Agreement metadata
                  </p>
                  <h2 class="text-xl font-bold text-foreground">
                    Phase 1 summary
                  </h2>
                </div>
              </div>
              <div class="grid gap-4 sm:grid-cols-3">
                <div class="rounded-3xl border border-border/30 bg-background/80 p-4">
                  <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                    Agreement type
                  </p>
                  <p class="text-sm font-semibold text-foreground">
                    {mou.agreement_type || "Not specified"}
                  </p>
                </div>
                <div class="rounded-3xl border border-border/30 bg-background/80 p-4">
                  <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                    Business objective
                  </p>
                  <p class="text-sm font-semibold text-foreground">
                    {mou.business_objective || "Not specified"}
                  </p>
                </div>
                <div class="rounded-3xl border border-border/30 bg-background/80 p-4">
                  <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                    Parties
                  </p>
                  <p class="text-sm font-semibold text-foreground">
                    {mou.party_names && mou.party_names.length > 0
                      ? mou.party_names.join(" / ")
                      : "Not captured"}
                  </p>
                </div>
              </div>
            </section>

            <MOUExecution
              mouId={`${mou.mou_id}`}
              title={mou.title}
              _referenceNo={mou.reference_no}
              initialStatus={mou.status}
              bindingMetadata={(mou.binding_metadata as
                | Record<string, boolean>
                | undefined) ?? {}}
              clauses={{
                description: mou.description,
                governing_law: mou.governing_law,
                ip_terms: mou.ip_terms,
                renewal_terms: mou.renewal_terms,
                termination_clause: mou.termination_clause,
              }}
              initialAuditLogs={auditLogs}
              currentUserPartyId={currentUserPartyId}
              parties={parties}
              initialSignedState={mou.signed_state}
              latestPayment={latestPayment}
              paymentStatus={paymentStatus}
              blockchainTxHash={mou.blockchain_tx_hash}
              contentHtml={mou.content_html || ""}
            />

            <section class="glass-card rounded-[2rem] p-6 border border-border/40">
              <div class="flex items-center justify-between gap-4 mb-4">
                <div>
                  <p class="text-xs uppercase tracking-widest text-muted-foreground">
                    Payment status
                  </p>
                  <h2 class="text-xl font-bold text-foreground">
                    Document billing summary
                  </h2>
                </div>
                <span
                  class={`text-xs font-semibold uppercase tracking-widest ${
                    paymentStatus?.isPaid
                      ? "text-emerald-400"
                      : paymentStatus?.requiresPayment
                      ? "text-amber-300"
                      : "text-muted-foreground"
                  }`}
                >
                  {paymentStatus?.isPaid
                    ? "Paid"
                    : paymentStatus?.requiresPayment
                    ? "Payment required"
                    : "Not required"}
                </span>
              </div>
              <div class="rounded-2xl border border-border/40 bg-background/80 p-4 space-y-3 text-sm">
                <p class="text-sm text-foreground/80">
                  {paymentStatus?.isPaid
                    ? "Latest billing transaction settled for this MOU."
                    : paymentStatus?.requiresPayment
                    ? "This MOU requires payment before finalization can proceed."
                    : "No payment obligation is currently active for this MOU."}
                </p>
                {paymentStatus?.isPaid && latestPayment
                  ? (
                    <div class="grid gap-2 sm:grid-cols-3 text-sm">
                      <div>
                        <p class="font-semibold">Last paid</p>
                        <p>
                          {new Date(latestPayment.created_at).toLocaleString()}
                        </p>
                      </div>
                      <div>
                        <p class="font-semibold">Amount</p>
                        <p>KES {Number(latestPayment.amount).toFixed(2)}</p>
                      </div>
                      <div>
                        <p class="font-semibold">Receipt</p>
                        <p>{latestPayment.mpesa_receipt_number ?? "Pending"}</p>
                      </div>
                    </div>
                  )
                  : null}
              </div>
            </section>

            <section class="glass-card rounded-[2rem] p-6 border border-border/40">
              <div class="flex items-center justify-between gap-4 mb-4">
                <div>
                  <p class="text-xs uppercase tracking-widest text-muted-foreground">
                    Compliance & trust
                  </p>
                  <h2 class="text-xl font-bold text-foreground">
                    Regulatory and institutional readiness
                  </h2>
                </div>
                <span
                  class={`text-xs font-semibold uppercase tracking-widest ${
                    stamp?.stamp_status === "verified"
                      ? "text-emerald-400"
                      : stamp?.stamp_status === "registered"
                      ? "text-teal-accent"
                      : "text-muted-foreground"
                  }`}
                >
                  {stamp?.stamp_status === "verified"
                    ? "✓ E-Stamp Verified"
                    : stamp?.stamp_status === "registered"
                    ? "◐ E-Stamp Registered"
                    : "Compliance Pending"}
                </span>
              </div>
              <div class="rounded-2xl border border-border/40 bg-background/80 p-4 space-y-4 text-sm">
                <div>
                  <p class="text-xs text-muted-foreground mb-2">Jurisdiction</p>
                  <p class="font-semibold">
                    {stamp?.stamp_metadata?.jurisdiction || mou.jurisdiction ||
                      "Kenya"}
                  </p>
                </div>
                {stamp
                  ? (
                    <div>
                      <p class="text-xs text-muted-foreground mb-2">
                        Stamp Status
                      </p>
                      <div class="grid gap-3 sm:grid-cols-2">
                        <div>
                          <p class="text-xs text-foreground/70">
                            Stamp Reference
                          </p>
                          <p class="font-mono">
                            {stamp.stamp_reference || "—"}
                          </p>
                        </div>
                        {stamp.kra_duty_amount
                          ? (
                            <div>
                              <p class="text-xs text-foreground/70">KRA Duty</p>
                              <p class="font-semibold">
                                KES {Number(stamp.kra_duty_amount).toFixed(2)}
                              </p>
                            </div>
                          )
                          : null}
                        {stamp.kra_reference
                          ? (
                            <div>
                              <p class="text-xs text-foreground/70">
                                KRA Receipt
                              </p>
                              <p class="font-mono text-xs">
                                {stamp.kra_reference}
                              </p>
                            </div>
                          )
                          : null}
                        {stamp.stamp_date
                          ? (
                            <div>
                              <p class="text-xs text-foreground/70">
                                Registered
                              </p>
                              <p>
                                {new Date(stamp.stamp_date).toLocaleString()}
                              </p>
                            </div>
                          )
                          : null}
                      </div>
                    </div>
                  )
                  : (
                    <div>
                      <p class="text-xs text-foreground/70">
                        E-Stamp Registration
                      </p>
                      <p class="text-foreground/50">
                        No e-stamp has been registered for this MOU yet.
                      </p>
                    </div>
                  )}
                {mou.compliance_notes || stamp?.compliance_notes
                  ? (
                    <div class="mt-3 pt-3 border-t border-border/40">
                      <p class="text-xs text-muted-foreground mb-1">
                        Compliance Notes
                      </p>
                      <p class="text-xs text-foreground/80">
                        {stamp?.compliance_notes || mou.compliance_notes}
                      </p>
                    </div>
                  )
                  : null}
                <div class="mt-3 pt-3 border-t border-border/40 flex gap-2">
                  {stamp?.stamp_status === "verified" && (
                    <div class="flex items-center gap-2 text-xs text-emerald-400">
                      <span>✓</span>
                      <span>Government-ready</span>
                    </div>
                  )}
                  {(stamp?.stamp_metadata?.jurisdiction || mou.jurisdiction) ===
                      "Kenya" && (
                    <div class="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>🇰🇪</span>
                      <span>Kenya jurisdiction</span>
                    </div>
                  )}
                </div>
              </div>
            </section>

            {partnerMOUs.length > 0 && (
              <section class="glass-card rounded-[2rem] p-6 border border-border/40">
                <div class="flex items-center justify-between gap-4 mb-4">
                  <div>
                    <p class="text-xs uppercase tracking-widest text-muted-foreground">
                      Partner History
                    </p>
                    <h2 class="text-xl font-bold text-foreground">
                      Other MOUs with these partners
                    </h2>
                  </div>
                  <span class="text-xs font-semibold uppercase tracking-widest text-primary">
                    {partnerMOUs.length} agreements
                  </span>
                </div>
                <div class="space-y-3">
                  {partnerMOUs.map((pm) => (
                    <a
                      key={pm.mou_id}
                      href={`/mou/${pm.mou_id}`}
                      class="block rounded-2xl border border-border/30 bg-background/50 p-4 hover:border-primary/30 hover:bg-primary/5 transition-all"
                    >
                      <div class="flex items-start justify-between gap-4">
                        <div class="flex-1 min-w-0">
                          <div class="flex items-center gap-2 mb-1">
                            <span class="text-xs font-mono text-muted-foreground">
                              {pm.reference_no}
                            </span>
                            <span
                              class={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full ${
                                pm.status === "Active"
                                  ? "bg-emerald-500/10 text-emerald-400"
                                  : pm.status === "Draft"
                                  ? "bg-amber-500/10 text-amber-400"
                                  : "bg-rose-500/10 text-rose-400"
                              }`}
                            >
                              {pm.status}
                            </span>
                          </div>
                          <p class="text-sm font-semibold text-foreground truncate">
                            {pm.title}
                          </p>
                          <p class="text-xs text-muted-foreground mt-1">
                            {pm.party_names?.join(" & ") || "Unknown parties"}
                          </p>
                        </div>
                        <span class="text-muted-foreground">→</span>
                      </div>
                    </a>
                  ))}
                </div>
              </section>
            )}

            <section class="glass-card rounded-[2rem] p-6 border border-border/40">
              <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
                <div>
                  <p class="text-xs uppercase tracking-widest text-muted-foreground">
                    Execution snapshot
                  </p>
                  <h2 class="text-xl font-bold text-foreground">
                    Live workflow status
                  </h2>
                </div>
                <span class="text-xs font-semibold uppercase tracking-widest text-primary">
                  Action-ready
                </span>
              </div>

              <div class="grid gap-3 sm:grid-cols-3">
                <div class="rounded-3xl border border-border/40 bg-background/80 p-4">
                  <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                    Due soon
                  </p>
                  <p class="text-3xl font-black text-foreground">
                    {dueSoonCount}
                  </p>
                  <p class="text-xs text-muted-foreground mt-2">
                    Items due within 30 days
                  </p>
                </div>
                <div class="rounded-3xl border border-border/40 bg-background/80 p-4">
                  <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                    Completed
                  </p>
                  <p class="text-3xl font-black text-foreground">
                    {completedObligations}
                  </p>
                  <p class="text-xs text-muted-foreground mt-2">
                    Obligations marked complete
                  </p>
                </div>
                <div class="rounded-3xl border border-border/40 bg-background/80 p-4">
                  <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                    Risk signals
                  </p>
                  <p class="text-3xl font-black text-foreground">
                    {simulations.length}
                  </p>
                  <p class="text-xs text-muted-foreground mt-2">
                    Active assessments in timeline
                  </p>
                </div>
              </div>
            </section>

            {/* Obligations Tracker — anchor for ?section=obligations */}
            <section
              id="obligations"
              class="glass-card rounded-[2rem] p-6 md:p-10 border border-border/40 scroll-mt-24"
            >
              <div class="flex items-center justify-between gap-4 mb-6 border-b border-border/20 pb-5">
                <div>
                  <p class="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                    Lifecycle
                  </p>
                  <h2 class="text-xl font-bold text-foreground flex items-center gap-2">
                    <span>📋</span> Obligations Tracker
                  </h2>
                </div>
                <div class="flex items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  <span class="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                    {obligations.filter((o) => o.status === "Completed").length}
                    {" "}
                    done
                  </span>
                  <span class="px-2.5 py-1 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                    {overdueCount} overdue
                  </span>
                </div>
              </div>
              <ObligationTracker
                mouId={`${mou.mou_id}`}
                initialObligations={obligations.map((o) => ({
                  obligation_id: `${o.obligation_id}`,
                  mou_id: `${o.mou_id}`,
                  title: o.title,
                  description: o.description,
                  due_date: `${o.due_date}`,
                  status: o.status,
                  assigned_party: o.responsible_party_id,
                  reminder_count: 0,
                }))}
              />
            </section>
          </div>

          {/* ── Sidebar Column ── */}
          <div class="space-y-8">
            <ExperienceRefreshIsland
              mouId={`${mou.mou_id}`}
              initialExperience={experience}
              onRefresh={(_updated) => {
                // Live updates are handled inside the island.
              }}
            />

            {/* AI Risk Assessor + Dispute Simulator */}
            <section class="glass-card rounded-[2rem] p-6 border border-border/40 relative overflow-hidden">
              <div class="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-primary to-transparent opacity-50">
              </div>

              <h2 class="text-lg font-bold text-primary flex items-center gap-2 mb-2">
                <svg
                  class="w-5 h-5 animate-pulse"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M13 10V3L4 14h7v7l9-11h-7z"
                  />
                </svg>
                AI Risk Assessor
              </h2>

              <DisputeSimulationPanel
                mouId={`${mou.mou_id}`}
                parties={parties.map((p) => ({
                  party_id: String(p.party_id),
                  name: p.name,
                  role: p.role,
                }))}
                simulations={simulations.map((s) => ({
                  simulation_id: s.simulation_id,
                  scenario_title: s.scenario_title,
                  legal_risk_level: s.legal_risk_level || "medium",
                  ai_analysis: s.ai_analysis || "",
                  recommended_remedies: s.recommended_remedies || "",
                  estimated_impact_text: "",
                  estimated_impact_financial: s.estimated_impact_financial,
                  created_at: s.created_at,
                }))}
                isFinalized={!!mou.is_finalized}
              />
            </section>

            {/* Amendments */}
            <section class="glass-card rounded-[2rem] p-6 border border-border/40">
              <h2 class="text-lg font-bold text-primary flex items-center gap-2 mb-2">
                <svg
                  class="w-5 h-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                  />
                </svg>
                Amendments
              </h2>
              <AmendmentManager
                amendments={amendments.map((a) => {
                  const amendment = a as Amendment;
                  return {
                    amendment_id: String(amendment.amendment_id),
                    amendment_no: amendment.amendment_no,
                    title: amendment.title,
                    description: amendment.description,
                    status: amendment.status,
                    proposed_by: String(amendment.proposed_by),
                    changes_json: amendment.changes_json,
                    review_comments: amendment.review_comments as string | null,
                    created_at: String(amendment.created_at),
                  };
                })}
                isAdmin={["admin", "superadmin"].includes(
                  (state as { user?: { role?: string } })?.user?.role || "",
                )}
                onAmendmentReviewed={() => globalThis.location.reload()}
                currentUserPartyId={currentUserPartyId}
                mouId={`${mou.mou_id}`}
              />
            </section>

            {/* Sealed Document — Stamp, Signatures & Hash Verification */}
            {(stamp || mou.signed_state?.parties?.length ||
              mou.blockchain_tx_hash) && (
              <section class="glass-card rounded-[2rem] p-0 border border-border/40 overflow-hidden">
                <div class="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent p-6 border-b border-border/20">
                  <p class="text-xs uppercase tracking-widest text-muted-foreground mb-1">
                    Sealed Document
                  </p>
                  <h2 class="text-xl font-bold text-foreground">
                    Digital Signature & Verification
                  </h2>
                </div>

                <div class="p-6 space-y-6">
                  {/* Visual Stamp */}
                  {stamp && (
                    <div class="flex flex-col md:flex-row gap-6">
                      <div
                        class={`shrink-0 w-48 h-48 rounded-2xl border-2 flex flex-col items-center justify-center p-4 text-center relative ${
                          stamp.stamp_status === "verified"
                            ? "border-emerald-400/60 bg-emerald-400/5"
                            : "border-muted-foreground/30 bg-muted/5"
                        }`}
                      >
                        {stamp.stamp_status === "verified" && (
                          <div class="absolute -top-3 -right-3 bg-emerald-400 text-black text-[9px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full">
                            Verified
                          </div>
                        )}
                        <svg
                          class={`w-10 h-10 mb-2 ${
                            stamp.stamp_status === "verified"
                              ? "text-emerald-400"
                              : "text-muted-foreground"
                          }`}
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="1.5"
                            d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                          />
                        </svg>
                        <p class="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                          E-Stamp
                        </p>
                        <p class="text-xs font-bold mt-1">
                          {stamp.stamp_reference || "Pending"}
                        </p>
                        {stamp.kra_duty_amount && (
                          <p class="text-[10px] text-muted-foreground mt-1">
                            KES {Number(stamp.kra_duty_amount).toLocaleString()}
                          </p>
                        )}
                      </div>

                      <div class="flex-1 space-y-3">
                        <h3 class="text-sm font-bold text-foreground">
                          Stamp Details
                        </h3>
                        <div class="grid grid-cols-2 gap-3 text-sm">
                          <div>
                            <p class="text-[10px] text-muted-foreground uppercase tracking-widest">
                              Status
                            </p>
                            <p
                              class={`font-semibold ${
                                stamp.stamp_status === "verified"
                                  ? "text-emerald-400"
                                  : ""
                              }`}
                            >
                              {stamp.stamp_status?.charAt(0).toUpperCase()}
                              {stamp.stamp_status?.slice(1)}
                            </p>
                          </div>
                          {stamp.stamp_date && (
                            <div>
                              <p class="text-[10px] text-muted-foreground uppercase tracking-widest">
                                Date
                              </p>
                              <p class="font-semibold">
                                {new Date(stamp.stamp_date)
                                  .toLocaleDateString()}
                              </p>
                            </div>
                          )}
                          {stamp.kra_reference && (
                            <div>
                              <p class="text-[10px] text-muted-foreground uppercase tracking-widest">
                                KRA Receipt
                              </p>
                              <p class="font-mono text-xs">
                                {stamp.kra_reference}
                              </p>
                            </div>
                          )}
                          {stamp.compliance_notes && (
                            <div class="col-span-2">
                              <p class="text-[10px] text-muted-foreground uppercase tracking-widest">
                                Compliance
                              </p>
                              <p class="text-xs text-foreground/70">
                                {stamp.compliance_notes}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Party Signatures */}
                  {mou.signed_state?.parties &&
                    mou.signed_state.parties.length > 0 && (
                    <div class="border-t border-border/20 pt-6">
                      <h3 class="text-sm font-bold text-foreground mb-4">
                        Party Signatures
                      </h3>
                      <div class="grid gap-4 sm:grid-cols-2">
                        {mou.signed_state.parties.map((
                          sig: Record<string, unknown>,
                        ) => (
                          <div class="rounded-xl border border-border/30 bg-background/60 p-4 relative overflow-hidden">
                            <div class="absolute top-0 right-0 w-16 h-16 bg-emerald-400/5 rounded-bl-full" />
                            <div class="relative z-10">
                              <div class="flex items-center gap-2 mb-3">
                                <div class="w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center text-xs font-bold text-primary">
                                  {String(sig.name || "?").charAt(0)}
                                </div>
                                <div>
                                  <p class="text-sm font-bold text-foreground">
                                    {String(sig.name)}
                                  </p>
                                  <p class="text-[10px] text-muted-foreground">
                                    {String(sig.role)}
                                  </p>
                                </div>
                              </div>
                              <div class="flex items-center gap-2 text-emerald-400 text-xs mb-2">
                                <svg
                                  class="w-3.5 h-3.5"
                                  fill="none"
                                  viewBox="0 0 24 24"
                                  stroke="currentColor"
                                >
                                  <path
                                    stroke-linecap="round"
                                    stroke-linejoin="round"
                                    stroke-width="2"
                                    d="M5 13l4 4L19 7"
                                  />
                                </svg>
                                <span class="font-semibold">Signed</span>
                                {sig.signed_at && (
                                  <span class="text-muted-foreground">
                                    {new Date(String(sig.signed_at))
                                      .toLocaleDateString()}
                                  </span>
                                )}
                              </div>
                              {sig.signature_metadata &&
                                typeof sig.signature_metadata === "object" && (
                                <div class="text-[10px] text-muted-foreground mt-2 flex items-center gap-3">
                                  {typeof (sig.signature_metadata as Record<
                                        string,
                                        unknown
                                      >).method === "string" && (
                                    <span>
                                      Method:{" "}
                                      {(sig.signature_metadata as Record<
                                        string,
                                        unknown
                                      >).method}
                                    </span>
                                  )}
                                  {typeof (sig.signature_metadata as Record<
                                        string,
                                        unknown
                                      >).ip === "string" && (
                                    <span>
                                      IP: {(sig.signature_metadata as Record<
                                        string,
                                        unknown
                                      >).ip}
                                    </span>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Blockchain Hash Verification */}
                  {mou.blockchain_tx_hash && (
                    <div class="border-t border-border/20 pt-6">
                      <h3 class="text-sm font-bold text-foreground mb-4">
                        Blockchain Verification
                      </h3>
                      <div class="rounded-xl border border-border/30 bg-background/60 p-4">
                        <div class="flex items-center gap-3 mb-3">
                          <div class="w-8 h-8 rounded-full bg-emerald-400/10 flex items-center justify-center">
                            <svg
                              class="w-4 h-4 text-emerald-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                stroke-width="2"
                                d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
                              />
                            </svg>
                          </div>
                          <div>
                            <p class="text-xs font-bold text-foreground">
                              Immutable Ledger Anchor
                            </p>
                            <p class="text-[10px] text-muted-foreground">
                              This document has been sealed on the blockchain
                            </p>
                          </div>
                        </div>
                        <div class="bg-background/80 rounded-lg p-3 font-mono text-xs text-muted-foreground break-all border border-border/20">
                          <span class="text-emerald-400 font-bold">TX:</span>
                          {" "}
                          {mou.blockchain_tx_hash}
                        </div>
                        <div class="mt-3 flex items-center gap-4">
                          <div class="flex items-center gap-2 text-xs text-emerald-400">
                            <svg
                              class="w-3.5 h-3.5"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                            >
                              <path
                                stroke-linecap="round"
                                stroke-linejoin="round"
                                stroke-width="2"
                                d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"
                              />
                            </svg>
                            <span class="font-semibold">Sealed & Verified</span>
                          </div>
                          {mou.is_finalized && (
                            <div class="flex items-center gap-2 text-xs text-muted-foreground">
                              <span>
                                Finalized {mou.finalized_at
                                  ? new Date(String(mou.finalized_at))
                                    .toLocaleDateString()
                                  : ""}
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Legal Parameters */}
            <section class="glass-card rounded-[2rem] p-6 border border-border/40">
              <h2 class="text-xs font-bold uppercase tracking-widest text-muted-foreground mb-5 pb-4 border-b border-border/10">
                Core Parameters
              </h2>
              <div class="space-y-5">
                <div class="bg-foreground/20 p-4 rounded-xl border border-border/5">
                  <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                    Governing Law
                  </p>
                  <p class="text-sm font-bold text-foreground font-serif">
                    {mou.governing_law || "Unspecified"}
                  </p>
                </div>
                <div class="bg-foreground/20 p-4 rounded-xl border border-border/5">
                  <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                    Confidentiality Tier
                  </p>
                  <p class="text-sm font-bold text-foreground capitalize flex items-center gap-2">
                    {mou.confidentiality_level === "secret" ||
                        mou.confidentiality_level === "confidential"
                      ? (
                        <svg
                          class="w-4 h-4 text-rose-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z"
                          />
                        </svg>
                      )
                      : null}
                    {mou.confidentiality_level}
                  </p>
                </div>
                <div class="bg-foreground/20 p-4 rounded-xl border border-border/5">
                  <p class="text-[9px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                    Execution Window
                  </p>
                  <div class="flex items-center gap-2 text-sm font-mono text-foreground">
                    <span>{new Date(mou.start_date).toLocaleDateString()}</span>
                    <span class="text-muted-foreground">→</span>
                    <span
                      class={isExpiringSoon ? "text-amber-400 font-bold" : ""}
                    >
                      {new Date(mou.end_date).toLocaleDateString()}
                    </span>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}
