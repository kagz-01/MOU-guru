// routes/mou/[id]/milestones.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import { getAccessibleMOUById } from "../../../../database/models/mou.ts";
import { MOU } from "../../../../database/models/mou.ts";
import {
  createMilestone,
  deleteMilestone,
  getMilestonesByMOU,
  Milestone,
  updateMilestoneStatus,
} from "../../../../database/models/milestone.ts";
import { getAllParties } from "../../../../database/models/party.ts";
import { Party } from "../../../../database/models/party.ts";

type PageData = {
  mou: MOU;
  milestones: Milestone[];
  parties: Party[];
};

export const handler: Handlers<PageData | null> = {
  async GET(_, ctx) {
    const { id } = ctx.params;
    const mouId = Number(id);
    const user = ctx.state.user as { tenant_id?: string } | undefined;
    const tenantId = user?.tenant_id;

    const mou = tenantId
      ? await getAccessibleMOUById(mouId.toString(), tenantId)
      : null;
    if (!mou) {
      return ctx.renderNotFound();
    }

    const milestones = await getMilestonesByMOU(mouId);
    const parties = (await getAllParties()) as Party[];

    return ctx.render({
      mou,
      milestones,
      parties,
    });
  },

  async POST(req, ctx) {
    const { id } = ctx.params;
    const mouId = Number(id);
    const form = await req.formData();

    const action = form.get("action")?.toString();

    if (action === "create") {
      const milestone: Omit<Milestone, "milestone_id"> = {
        mou_id: mouId,
        title: form.get("title")?.toString() || "",
        due_date: new Date(form.get("due_date")?.toString() || ""),
        responsible_party_id: form.get("responsible_party_id")
          ? Number(form.get("responsible_party_id"))
          : null,
        status: "Pending",
        notes: form.get("notes")?.toString() || null,
      };

      await createMilestone(milestone);
    } else if (action === "update_status") {
      const milestoneId = Number(form.get("milestone_id"));
      const status = form.get("status")?.toString() as Milestone["status"];
      await updateMilestoneStatus(milestoneId, status);
    } else if (action === "delete") {
      const milestoneId = Number(form.get("milestone_id"));
      await deleteMilestone(milestoneId);
    }

    return new Response("", {
      status: 303,
      headers: { Location: `/mou/${id}/milestones` },
    });
  },
};

import AppLayout from "../../../components/AppLayout.tsx";
import MouPageTabs from "../../../components/MouPageTabs.tsx";

export default function MOUMilestones({ data, state }: PageProps<PageData>) {
  const { mou, milestones, parties } = data;

  const getStatusClass = (status: Milestone["status"]) => {
    switch (status) {
      case "Done":
        return "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20";
      case "In Progress":
        return "bg-primary/10 text-primary border border-primary/20";
      case "Missed":
        return "bg-rose-500/10 text-rose-500 border border-rose-500/20";
      default:
        return "bg-amber-400/10 text-amber-500 border border-amber-400/20";
    }
  };

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="mous"
    >
      <div class="min-h-screen bg-background text-foreground p-4 md:p-8">
        <div class="max-w-6xl mx-auto space-y-12">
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
                Protocol Directory
              </a>
              <span class="text-muted-foreground/50">/</span>
              <span class="text-xs font-mono text-primary uppercase tracking-widest bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
                {mou.reference_no}
              </span>
            </div>
            <MouPageTabs mouId={`${mou.mou_id}`} active="Milestones" />
          </div>

          <header class="mb-12 border-b border-border/50 pb-8">
            <h1 class="text-4xl md:text-5xl font-serif font-black text-foreground tracking-wide">
              Protocol Milestones
            </h1>
            <p class="text-muted-foreground mt-2 text-lg font-bold">
              Tracking obligations and deliverables for {mou.title}
            </p>
          </header>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Timeline Column */}
            <div class="lg:col-span-2 space-y-8">
              <div class="flex items-center justify-between mb-4">
                <h2 class="text-xl font-bold text-foreground">
                  Current Milestones
                </h2>
                <div class="px-3 py-1 bg-background/50 border border-border/50 rounded-full text-xs font-mono text-muted-foreground font-bold">
                  {milestones.length} TRACKED
                </div>
              </div>

              {milestones.length === 0
                ? (
                  <div class="glass-card p-12 text-center text-muted-foreground font-bold">
                    No milestones have been tracked for this protocol yet.
                  </div>
                )
                : (
                  <div class="space-y-4">
                    {milestones.map((milestone) => {
                      const responsibleParty = parties.find((p) =>
                        p.party_id === milestone.responsible_party_id
                      );
                      return (
                        <div
                          key={milestone.milestone_id}
                          class="glass-card p-6 flex flex-col md:flex-row md:items-center gap-6"
                        >
                          <div class="flex-1 space-y-3">
                            <div class="flex flex-wrap items-center gap-3">
                              <span
                                class={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${
                                  getStatusClass(milestone.status)
                                }`}
                              >
                                {milestone.status}
                              </span>
                              <span class="text-xs font-mono text-muted-foreground font-bold">
                                DUE: {new Date(milestone.due_date)
                                  .toLocaleDateString()}
                              </span>
                            </div>
                            <h3 class="text-lg font-bold text-foreground">
                              {milestone.title}
                            </h3>
                            {milestone.notes && (
                              <p class="text-sm text-muted-foreground leading-relaxed font-bold">
                                {milestone.notes}
                              </p>
                            )}
                            <div class="flex items-center gap-2 pt-2">
                              <span class="w-6 h-6 rounded-full bg-border flex items-center justify-center text-[10px] text-muted-foreground">
                                {responsibleParty?.name.charAt(0) || "?"}
                              </span>
                              <span class="text-xs font-bold text-muted-foreground">
                                {responsibleParty?.name || "Unassigned"}
                              </span>
                            </div>
                          </div>

                          <div class="flex flex-row md:flex-col gap-2 shrink-0 border-t md:border-t-0 md:border-l border-border/50 pt-4 md:pt-0 md:pl-4">
                            <form method="POST" class="w-full flex gap-2">
                              <input
                                type="hidden"
                                name="action"
                                value="update_status"
                              />
                              <input
                                type="hidden"
                                name="milestone_id"
                                value={milestone.milestone_id}
                              />
                              <select
                                name="status"
                                class="w-full px-3 py-2 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-lg text-xs font-bold uppercase tracking-widest outline-none"
                              >
                                <option
                                  value="Pending"
                                  selected={milestone.status === "Pending"}
                                >
                                  Pending
                                </option>
                                <option
                                  value="In Progress"
                                  selected={milestone.status === "In Progress"}
                                >
                                  In Progress
                                </option>
                                <option
                                  value="Done"
                                  selected={milestone.status === "Done"}
                                >
                                  Done
                                </option>
                                <option
                                  value="Missed"
                                  selected={milestone.status === "Missed"}
                                >
                                  Missed
                                </option>
                              </select>
                              <button
                                type="submit"
                                class="px-3 py-2 bg-primary/10 text-primary hover:bg-primary/20 rounded-lg text-xs font-bold uppercase tracking-widest transition-colors"
                              >
                                Update
                              </button>
                            </form>
                            <form method="POST" class="w-full">
                              <input
                                type="hidden"
                                name="action"
                                value="delete"
                              />
                              <input
                                type="hidden"
                                name="milestone_id"
                                value={milestone.milestone_id}
                              />
                              <button
                                type="submit"
                                class="w-full px-3 py-2 border border-rose-500/20 text-rose-500 hover:bg-rose-500/10 rounded-lg text-xs font-bold uppercase tracking-widest transition-colors"
                              >
                                Remove
                              </button>
                            </form>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
            </div>

            {/* Create Column */}
            <div class="lg:col-span-1">
              <div class="sticky top-8">
                <h2 class="text-xl font-bold text-foreground mb-4">
                  Log Deliverable
                </h2>
                <form method="POST" class="glass-card p-6 space-y-5">
                  <input type="hidden" name="action" value="create" />

                  <div class="space-y-1">
                    <label
                      for="title"
                      class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Deliverable Title *
                    </label>
                    <input
                      type="text"
                      id="title"
                      name="title"
                      required
                      class="w-full px-4 py-3 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl font-bold text-sm outline-none"
                    />
                  </div>

                  <div class="space-y-1">
                    <label
                      for="due_date"
                      class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Due Date *
                    </label>
                    <input
                      type="date"
                      id="due_date"
                      name="due_date"
                      required
                      class="w-full px-4 py-3 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl font-mono text-sm outline-none"
                    />
                  </div>

                  <div class="space-y-1">
                    <label
                      for="responsible_party_id"
                      class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Responsible Entity
                    </label>
                    <select
                      id="responsible_party_id"
                      name="responsible_party_id"
                      class="w-full px-4 py-3 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl font-bold text-sm outline-none"
                    >
                      <option value="">-- Internal / Undesignated --</option>
                      {parties.map((party) => (
                        <option key={party.party_id} value={party.party_id}>
                          {party.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div class="space-y-1">
                    <label
                      for="notes"
                      class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Context / Notes
                    </label>
                    <textarea
                      id="notes"
                      name="notes"
                      rows={3}
                      class="w-full px-4 py-3 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl font-bold text-sm resize-none outline-none"
                    >
                    </textarea>
                  </div>

                  <button type="submit" class="w-full btn rounded-xl py-3 mt-4">
                    Register Milestone
                  </button>
                </form>
              </div>
            </div>
          </div>
        </div>
      </div>
    </AppLayout>
  );
}

{/* <head><title>MOU-Guru</title><meta name="description" content="MOU-Guru platform" /><meta property="og:title" content="MOU-Guru" /> */}
