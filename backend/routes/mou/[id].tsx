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
import { getAmendmentsByMOU } from "../../../database/models/amendment.ts";

type MOUViewData = {
  mou: MOU;
  obligations: Obligation[];
  parties: MOUPartyDetail[];
  stats: Awaited<ReturnType<typeof getCompletionStats>>;
  simulations: DisputeSimulation[];
  amendments: Awaited<ReturnType<typeof getAmendmentsByMOU>>;
  experience: ExperienceProfile;
  auditLogs: Awaited<ReturnType<typeof getAuditTrailForRecord>>;
  currentUserPartyId?: number;
  latestPayment: Awaited<ReturnType<typeof getLatestPaymentForMou>>;
  paymentStatus: {
    isPaid: boolean;
    requiresPayment: boolean;
    payment?: unknown;
  };
  stamp: MOUStamp | null;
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
              Number(id),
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
      ? Number(contact.party_id)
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

    const persistedExperience = await getExperienceStateByMOU(id);
    const experience = persistedExperience
      ? (persistedExperience as unknown as ExperienceProfile)
      : await generateExperienceProfile({
        mou,
        obligations,
        parties,
        simulations,
        currentUserRole: (ctx.state.user as { role: string } | undefined)?.role,
        recentActivity: [],
      });

    return ctx.render({
      mou,
      obligations,
      stats,
      simulations,
      amendments,
      parties,
      experience,
      auditLogs,
      currentUserPartyId: currentUserPartyId
        ? Number(currentUserPartyId)
        : undefined,
      latestPayment,
      paymentStatus,
      stamp,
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
  } = data;

  const isCritical = simulations.some((s) =>
    s.legal_risk_level === "critical" || s.legal_risk_level === "high"
  );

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

  const _workflowCards = experience.workflowTiles.length
    ? experience.workflowTiles
    : [
      {
        title: "Review Parties",
        subtitle: "Confirm stakeholder assignments and protocol exposure.",
        urgency: "medium",
        target: `/mou/${mou.mou_id}/parties`,
        actionLabel: "Review now",
      },
      {
        title: "Update Milestones",
        subtitle: "Keep deliverables aligned with the current execution plan.",
        urgency: "low",
        target: `/mou/${mou.mou_id}/milestones`,
        actionLabel: "Update timeline",
      },
      {
        title: "Upload Documents",
        subtitle:
          "Add the latest agreements, amendments, or verification files.",
        urgency: "low",
        target: `/mou/${mou.mou_id}/attachments`,
        actionLabel: "Attach evidence",
      },
    ];

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="mous"
    >
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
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
        </div>

        <div class="grid grid-cols-1 xl:grid-cols-3 gap-8">
          {/* ── Main Column ── */}
          <div class="xl:col-span-2 space-y-8">
            {/* Header Dossier */}
            <header
              class={`relative overflow-hidden p-8 md:p-12 rounded-[2rem] glass-card border border-border/40 ${
                isCritical
                  ? "border-rose-500/30 shadow-[0_0_40px_-10px_rgba(244,63,94,0.15)]"
                  : "shadow-2xl"
              }`}
            >
              <div
                class={`absolute inset-0 opacity-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] ${
                  isCritical
                    ? "from-rose-500 via-transparent to-transparent"
                    : "from-primary via-transparent to-transparent"
                }`}
              >
              </div>

              <div class="relative z-10 flex flex-col md:flex-row md:items-start justify-between gap-8">
                <div class="flex-1">
                  <div class="flex flex-wrap items-center gap-3 mb-6">
                    <span
                      class={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border flex items-center gap-2 ${
                        mou.status === "Active"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                          : mou.status === "Draft"
                          ? "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          : "bg-rose-500/10 text-rose-400 border-rose-500/20"
                      }`}
                    >
                      {mou.status === "Active" && (
                        <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse">
                        </span>
                      )}
                      {mou.status}
                    </span>

                    {isExpiringSoon && (
                      <span class="text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full border bg-amber-500/10 text-amber-400 border-amber-500/20 flex items-center gap-1.5">
                        <svg
                          class="w-3 h-3"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                          />
                        </svg>
                        Expiring in {daysUntilExpiry} days
                      </span>
                    )}
                  </div>

                  {/* PDF Export Button */}
                  <div class="mt-2 mb-1">
                    <a
                      href={`/api/mou/${mou.mou_id}/export`}
                      download
                      class={`inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest px-4 py-2 rounded-full border transition-all ${
                        mou.status === "Active"
                          ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20"
                          : "bg-muted/30 text-muted-foreground border-border/40 hover:bg-muted/50"
                      }`}
                    >
                      <svg
                        class="w-3.5 h-3.5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          stroke-linecap="round"
                          stroke-linejoin="round"
                          stroke-width={2}
                          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      Download PDF
                    </a>
                  </div>

                  <p class="text-xs uppercase tracking-[0.35em] text-primary/80 font-semibold mb-3">
                    Agreement Execution Hub
                  </p>
                  <h1 class="text-4xl md:text-5xl font-serif font-black text-foreground tracking-tight mb-4 leading-tight">
                    {mou.title}
                  </h1>
                  <p class="text-lg text-muted-foreground max-w-3xl leading-relaxed">
                    {mou.description ||
                      "No strategic overview provided for this documentation."}
                  </p>

                  <div class="mt-8 grid gap-3 sm:grid-cols-3">
                    <div class="rounded-3xl border border-border/40 bg-foreground/10 p-4">
                      <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                        Lifecycle stage
                      </p>
                      <p class="font-semibold text-foreground">
                        {mou.status}
                      </p>
                    </div>
                    <div class="rounded-3xl border border-border/40 bg-foreground/10 p-4">
                      <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                        Agreement window
                      </p>
                      <p class="font-semibold text-foreground">
                        {mou.start_date
                          ? new Date(mou.start_date).toLocaleDateString()
                          : "TBD"} — {mou.end_date
                          ? new Date(mou.end_date).toLocaleDateString()
                          : "TBD"}
                      </p>
                    </div>
                    <div class="rounded-3xl border border-border/40 bg-foreground/10 p-4">
                      <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-2">
                        Priority guide
                      </p>
                      <p class="font-semibold text-foreground">
                        {isExpiringSoon ? "Review soon" : "On schedule"}
                      </p>
                    </div>
                  </div>

                  <div class="mt-8 grid gap-4 sm:grid-cols-2">
                    <div class="rounded-3xl border border-border/40 bg-foreground/20 p-5">
                      <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-3">
                        Agreement timeline
                      </p>
                      <div class="grid gap-3 text-sm">
                        <div>
                          <p class="text-muted-foreground uppercase tracking-widest text-[10px] mb-1">
                            Start
                          </p>
                          <p class="font-semibold text-foreground">
                            {mou.start_date
                              ? new Date(mou.start_date).toLocaleDateString()
                              : "TBD"}
                          </p>
                        </div>
                        <div>
                          <p class="text-muted-foreground uppercase tracking-widest text-[10px] mb-1">
                            End
                          </p>
                          <p class="font-semibold text-foreground">
                            {mou.end_date
                              ? new Date(mou.end_date).toLocaleDateString()
                              : "TBD"}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div class="rounded-3xl border border-border/40 bg-foreground/20 p-5">
                      <p class="text-[10px] uppercase tracking-widest text-muted-foreground mb-3">
                        What to check
                      </p>
                      <div class="grid gap-3 text-sm">
                        <div>
                          <p class="text-muted-foreground uppercase tracking-widest text-[10px] mb-1">
                            Tracked obligations
                          </p>
                          <p class="font-semibold text-foreground">
                            {obligations.length}
                          </p>
                        </div>
                        <div>
                          <p class="text-muted-foreground uppercase tracking-widest text-[10px] mb-1">
                            Recent risk notes
                          </p>
                          <p class="font-semibold text-foreground">
                            {simulations.length}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="flex flex-col items-start md:items-end gap-4 shrink-0 bg-foreground/40 p-6 rounded-2xl border border-border/5">
                  <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                    Agreement Health
                  </p>
                  <div class="text-5xl font-serif font-black text-primary tracking-tighter">
                    {stats?.completion_percentage || 0}%
                  </div>
                  <div class="h-2 w-full overflow-hidden rounded-full bg-background/10 mt-2">
                    <div
                      class="h-full rounded-full bg-gradient-to-r from-primary to-foreground/80"
                      style={{ width: `${stats?.completion_percentage || 0}%` }}
                    />
                  </div>
                  <p class="text-xs font-mono text-muted-foreground mt-2">
                    {stats?.completed || 0} / {stats?.total || 0}{" "}
                    obligations complete
                  </p>
                  <p class="text-[10px] uppercase tracking-widest text-muted-foreground">
                    Last updated {new Date(mou.updated_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
            </header>

            {/* Immutable Ledger Verification */}
            <section class="glass-card rounded-[2rem] p-8 border border-border/40 relative overflow-hidden group">
              <div class="absolute inset-0 bg-gradient-to-r from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
              </div>

              <div class="flex items-start md:items-center justify-between flex-col md:flex-row gap-6 relative z-10">
                <div class="flex items-center gap-5">
                  <div
                    class={`w-12 h-12 rounded-xl flex items-center justify-center shadow-inner ${
                      mou.is_finalized
                        ? "bg-primary/20 text-primary shadow-primary/20"
                        : "bg-background/5 text-muted-foreground"
                    }`}
                  >
                    <svg
                      class="w-6 h-6"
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
                  </div>
                  <div>
                    <h2 class="text-lg font-bold text-foreground mb-1">
                      Immutable Ledger State
                    </h2>
                    {mou.is_finalized
                      ? (
                        <p class="text-xs text-muted-foreground">
                          Anchored to blockchain on {mou.finalized_at
                            ? new Date(mou.finalized_at).toLocaleString()
                            : "N/A"}
                        </p>
                      )
                      : (
                        <p class="text-xs text-muted-foreground">
                          Agreement is currently pending cryptographic
                          anchoring.
                        </p>
                      )}
                  </div>
                </div>

                {mou.is_finalized && mou.blockchain_tx_hash && (
                  <div class="bg-foreground/40 p-3 rounded-lg border border-border/5 w-full md:w-auto">
                    <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                      TX Hash
                    </p>
                    <p class="text-xs font-mono text-primary break-all">
                      {mou.blockchain_tx_hash}
                    </p>
                  </div>
                )}
              </div>
            </section>

            <MOUExecution
              mouId={`${mou.mou_id}`}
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
                        <p>KES {latestPayment.amount.toFixed(2)}</p>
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
                      ? "text-blue-400"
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
                                KES {stamp.kra_duty_amount.toFixed(2)}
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

            <section class="glass-card rounded-[2rem] p-6 border border-border/40">
              <div class="flex items-center justify-between gap-4 mb-4">
                <div>
                  <p class="text-xs uppercase tracking-widest text-muted-foreground">
                    Execution record
                  </p>
                  <h2 class="text-xl font-bold text-foreground">
                    Signed & finalized state
                  </h2>
                </div>
                <span class="text-xs font-semibold uppercase tracking-widest text-primary">
                  {mou.is_finalized ? "Finalized" : "Pending"}
                </span>
              </div>
              <div class="rounded-2xl border border-border/40 bg-foreground/20 p-4 space-y-2 text-sm">
                <p>
                  <span class="font-semibold">Version:</span>{" "}
                  {mou.version_no ?? 1}
                </p>
                <p>
                  <span class="font-semibold">Signed state:</span>{" "}
                  {mou.signed_state ? "Captured" : "Not yet recorded"}
                </p>
                <p>
                  <span class="font-semibold">Finalized:</span>{" "}
                  {mou.is_finalized ? "Yes" : "No"}
                </p>
                {mou.signed_state?.parties?.length
                  ? (
                    <div class="mt-3 text-xs text-muted-foreground space-y-4">
                      <div class="font-semibold">Party signatures:</div>
                      {mou.signed_state.parties.map((signature) => (
                        <div
                          key={`${signature.party_id}-${signature.signed_at}`}
                          class="space-y-1"
                        >
                          <p>
                            • {signature.name} ({signature.role}) signed by{" "}
                            {signature.signer_name} at{" "}
                            {new Date(signature.signed_at).toLocaleString()}
                          </p>
                          {signature.signature_metadata
                            ? (
                              <div class="ml-4 text-[11px] text-foreground/80">
                                <p>Metadata:</p>
                                {Object.entries(signature.signature_metadata)
                                  .map(([key, value]) => (
                                    <p key={key}>- {key}: {String(value)}</p>
                                  ))}
                              </div>
                            )
                            : null}
                        </div>
                      ))}
                    </div>
                  )
                  : null}
                {partySignatureSummaries.size > 0
                  ? (
                    <div class="mt-4 rounded-2xl border border-border/40 bg-foreground/10 p-4 text-xs">
                      <p class="font-semibold uppercase tracking-widest text-muted-foreground mb-2">
                        Party signature summary
                      </p>
                      <div class="space-y-3">
                        {Array.from(partySignatureSummaries.values()).map((
                          summary,
                        ) => (
                          <div
                            key={`${summary.partyName}-${summary.partyRole}`}
                            class="rounded-xl border border-border/20 bg-background/80 p-3"
                          >
                            <p class="font-semibold">
                              {summary.partyName} ({summary.partyRole})
                            </p>
                            <p>Signed clauses: {summary.signedCount}</p>
                            <p>
                              Last signed: {summary.latestSignature
                                ? new Date(summary.latestSignature)
                                  .toLocaleString()
                                : "Not yet signed"}
                            </p>
                            {summary.metadata
                              ? (
                                <p class="text-muted-foreground">
                                  Metadata captured
                                </p>
                              )
                              : null}
                          </div>
                        ))}
                      </div>
                    </div>
                  )
                  : null}
              </div>
            </section>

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

            {/* Obligations Timeline */}
            <section class="glass-card rounded-[2rem] p-8 md:p-12 border border-border/40">
              <h2 class="text-xl font-bold text-foreground flex items-center gap-3 mb-10 border-b border-border/40 pb-6">
                <svg
                  class="w-5 h-5 text-primary"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    stroke-width="2"
                    d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                Lifecycle Obligations
              </h2>

              <div class="space-y-6 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-px before:bg-gradient-to-b before:from-primary/50 before:via-border/50 before:to-transparent">
                {obligations.length === 0
                  ? (
                    <div class="text-muted-foreground italic pl-12">
                      No obligations currently tracked in the system.
                    </div>
                  )
                  : (
                    obligations.map((obs) => (
                      <div class="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group">
                        {/* Timeline Dot */}
                        <div
                          class={`flex items-center justify-center w-10 h-10 rounded-full border-[3px] border-background shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow-lg z-10
                          ${
                            obs.status === "Completed"
                              ? "bg-primary shadow-primary/30"
                              : obs.status === "Overdue"
                              ? "bg-rose-500 shadow-rose-500/30"
                              : "bg-amber-400 shadow-amber-400/30"
                          }
                        `}
                        >
                        </div>

                        {/* Card */}
                        <div class="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] bg-foreground/20 border border-border/5 p-5 rounded-2xl transition-all duration-300 hover:-translate-y-1 hover:border-border/20 hover:bg-foreground/40 group-hover:shadow-2xl">
                          <div class="flex flex-wrap items-start justify-between gap-3 mb-3">
                            <span
                              class={`text-[9px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border ${
                                obs.status === "Completed"
                                  ? "bg-primary/10 text-primary border-primary/20"
                                  : obs.status === "Overdue"
                                  ? "bg-rose-500/10 text-rose-400 border-rose-500/20"
                                  : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                              }`}
                            >
                              {obs.status}
                            </span>
                            <span class="text-[10px] font-mono text-muted-foreground flex items-center gap-1.5">
                              <svg
                                class="w-3 h-3"
                                fill="none"
                                viewBox="0 0 24 24"
                                stroke="currentColor"
                              >
                                <path
                                  stroke-linecap="round"
                                  stroke-linejoin="round"
                                  stroke-width="2"
                                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                                />
                              </svg>
                              {new Date(obs.due_date).toLocaleDateString()}
                            </span>
                          </div>
                          <h3 class="font-bold text-foreground mb-2 text-lg">
                            {obs.title}
                          </h3>
                          <p class="text-sm text-muted-foreground leading-relaxed mb-4">
                            {obs.description}
                          </p>
                          <div class="flex flex-wrap items-center gap-2 text-[10px] uppercase tracking-[0.32em] text-muted-foreground">
                            <span class="rounded-full bg-background/5 px-2.5 py-1 border border-border/10">
                              {obs.obligation_type ?? "Operational"}
                            </span>
                            <span class="rounded-full bg-background/5 px-2.5 py-1 border border-border/10">
                              {obs.status === "Completed" ? "Done" : obs.status}
                            </span>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
              </div>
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
                amendments={amendments.map((a) => ({
                  amendment_id: String(a.amendment_id),
                  amendment_no: a.amendment_no,
                  title: a.title,
                  description: a.description,
                  status: a.status,
                  proposed_by: String(a.proposed_by),
                  changes_json: a.changes_json,
                  review_comments: (a as Record<string, unknown>)
                    .review_comments as string | null,
                  created_at: String(a.created_at),
                }))}
                isAdmin={["admin", "superadmin"].includes(
                  (ctx.state.user as { role?: string })?.role || "",
                )}
                onAmendmentReviewed={() => globalThis.location.reload()}
              />
            </section>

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
