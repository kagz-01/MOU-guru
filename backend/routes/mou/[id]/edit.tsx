// routes/mou/[id]/edit.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import { getMOUById, updateMOU } from "../../../../database/models/mou.ts";
import { MOU } from "../../../../database/models/mou.ts";
import AppLayout from "../../../islands/AppLayout.tsx";

export const handler: Handlers<MOU | null> = {
  async GET(_, ctx) {
    const { id } = ctx.params;
    const mou = await getMOUById(id);
    if (!mou) {
      return ctx.renderNotFound();
    }
    return ctx.render(mou);
  },

  async POST(req, ctx) {
    const { id } = ctx.params;
    const form = await req.formData();

    const binding_metadata = {
      description: form.get("binding_description") === "on",
      governing_law: form.get("binding_governing_law") === "on",
      ip_terms: form.get("binding_ip_terms") === "on",
      renewal_terms: form.get("binding_renewal_terms") === "on",
      termination_clause: form.get("binding_termination_clause") === "on",
    };

    const updates = {
      title: form.get("title")?.toString(),
      description: form.get("description")?.toString(),
      start_date: new Date(form.get("start_date")?.toString() || ""),
      end_date: new Date(form.get("end_date")?.toString() || ""),
      status: form.get("status")?.toString() as MOU["status"],
      governing_law: form.get("governing_law")?.toString(),
      confidentiality: form.get("confidentiality") === "on",
      ip_terms: form.get("ip_terms")?.toString(),
      renewal_terms: form.get("renewal_terms")?.toString(),
      termination_clause: form.get("termination_clause")?.toString(),
      binding_metadata,
    };

    await updateMOU(id, updates);
    return new Response("", {
      status: 303,
      headers: { Location: `/mou/${id}` },
    });
  },
};

export default function EditMOU({ data, state }: PageProps<MOU>) {
  if (!data) return <div class="p-8 text-foreground">MOU Not found</div>;

  const bm = data.binding_metadata || {};

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="mous"
    >
      <div class="bg-background text-foreground p-4 md:p-8">
        <div class="max-w-4xl mx-auto">
          {/* Navigation & Header */}
          <div class="mb-8">
            <a
              href={`/mou/${data.mou_id}`}
              class="text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-primary transition-colors"
            >
              ← Discard and Retreat
            </a>
          </div>

          <div class="mb-10 border-b border-border/50 pb-8">
            <span class="text-[10px] font-bold font-mono text-primary uppercase tracking-widest bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
              REF // {data.reference_no}
            </span>
            <h1 class="text-2xl sm:text-xl md:text-2xl font-serif font-black text-foreground tracking-wide mt-4">
              Re-Draft Parameters
            </h1>
            <p class="text-muted-foreground mt-2 text-lg font-bold">
              Edit MOU clauses and modify enforceability bounds.
            </p>
          </div>

          <form
            method="POST"
            class="glass-card p-8 md:p-12 space-y-8"
          >
            {/* Title */}
            <div class="space-y-2">
              <label
                for="title"
                class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
              >
                Strategic Designation *
              </label>
              <input
                type="text"
                id="title"
                name="title"
                value={data.title}
                required
                class="w-full px-6 py-4 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl transition-all font-serif font-bold text-xl outline-none"
              />
            </div>

            {/* Dates */}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div class="space-y-2">
                <label
                  for="start_date"
                  class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                >
                  Initiation Date *
                </label>
                <input
                  type="date"
                  id="start_date"
                  name="start_date"
                  value={data.start_date.toISOString().split("T")[0]}
                  required
                  class="w-full px-6 py-4 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl transition-all font-mono text-lg outline-none"
                />
              </div>

              <div class="space-y-2">
                <label
                  for="end_date"
                  class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                >
                  Termination Date *
                </label>
                <input
                  type="date"
                  id="end_date"
                  name="end_date"
                  value={data.end_date.toISOString().split("T")[0]}
                  required
                  class="w-full px-6 py-4 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl transition-all font-mono text-lg outline-none"
                />
              </div>
            </div>

            {/* Status */}
            <div class="space-y-2">
              <label
                for="status"
                class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
              >
                Agreement Status
              </label>
              <select
                id="status"
                name="status"
                class="w-full px-6 py-4 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl transition-all font-bold uppercase tracking-wider text-sm outline-none"
              >
                {[
                  "Draft",
                  "Pending Approval",
                  "Active",
                  "Expired",
                  "Terminated",
                  "Renewed",
                ].map((s) => (
                  <option key={s} value={s} selected={data.status === s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>

            {/* Description */}
            <div class="space-y-3">
              <div class="flex justify-between items-center">
                <label
                  for="description"
                  class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                >
                  Strategic Overview & Intent
                </label>
                <label class="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    name="binding_description"
                    checked={bm.description === true}
                    class="w-4 h-4 cursor-pointer accent-rose-500"
                  />
                  <span class="text-[10px] font-bold uppercase tracking-widest text-rose-500 group-hover:text-rose-400 transition-colors">
                    Set Binding
                  </span>
                </label>
              </div>
              <textarea
                id="description"
                name="description"
                rows={5}
                class="w-full px-6 py-4 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl transition-all font-serif font-bold text-lg resize-none outline-none"
              >
                {data.description}
              </textarea>
            </div>

            {/* Governing Law & Confidentiality */}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div class="space-y-3">
                <div class="flex justify-between items-center">
                  <label
                    for="governing_law"
                    class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                  >
                    Governing Law
                  </label>
                  <label class="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      name="binding_governing_law"
                      checked={bm.governing_law === true}
                      class="w-4 h-4 cursor-pointer accent-rose-500"
                    />
                    <span class="text-[10px] font-bold uppercase tracking-widest text-rose-500 group-hover:text-rose-400 transition-colors">
                      Set Binding
                    </span>
                  </label>
                </div>
                <input
                  type="text"
                  id="governing_law"
                  name="governing_law"
                  value={data.governing_law || ""}
                  class="w-full px-6 py-4 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl transition-all font-serif font-bold text-lg outline-none"
                />
              </div>

              <div class="flex items-end pb-2">
                <div class="relative flex items-center p-4 border border-border/50 rounded-xl bg-background/50 w-full hover:border-primary cursor-pointer transition-colors group">
                  <input
                    type="checkbox"
                    id="confidentiality"
                    name="confidentiality"
                    checked={data.confidentiality_level === "confidential"}
                    class="w-5 h-5 outline-none bg-transparent border-border accent-primary cursor-pointer rounded"
                  />
                  <label
                    htmlFor="confidentiality"
                    class="ml-4 block text-xs font-bold uppercase tracking-widest flex-1 cursor-pointer text-muted-foreground group-hover:text-primary transition-colors"
                  >
                    Strict Confidentiality (Binding)
                  </label>
                </div>
              </div>
            </div>

            {/* IP Terms */}
            <div class="space-y-3">
              <div class="flex justify-between items-center">
                <label
                  for="ip_terms"
                  class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                >
                  IP Directives
                </label>
                <label class="flex items-center gap-2 cursor-pointer group">
                  <input
                    type="checkbox"
                    name="binding_ip_terms"
                    checked={bm.ip_terms === true}
                    class="w-4 h-4 cursor-pointer accent-rose-500"
                  />
                  <span class="text-[10px] font-bold uppercase tracking-widest text-rose-500 group-hover:text-rose-400 transition-colors">
                    Set Binding
                  </span>
                </label>
              </div>
              <textarea
                id="ip_terms"
                name="ip_terms"
                rows={4}
                class="w-full px-6 py-4 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl transition-all font-serif font-bold text-lg resize-none outline-none"
              >
                {data.ip_terms || ""}
              </textarea>
            </div>

            {/* Renewal & Termination */}
            <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div class="space-y-3">
                <div class="flex justify-between items-center">
                  <label
                    for="renewal_terms"
                    class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                  >
                    Renewal Matrix
                  </label>
                  <label class="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      name="binding_renewal_terms"
                      checked={bm.renewal_terms === true}
                      class="w-4 h-4 cursor-pointer accent-rose-500"
                    />
                    <span class="text-[10px] font-bold uppercase tracking-widest text-rose-500 group-hover:text-rose-400 transition-colors">
                      Set Binding
                    </span>
                  </label>
                </div>
                <input
                  type="text"
                  id="renewal_terms"
                  name="renewal_terms"
                  value={data.renewal_terms || ""}
                  class="w-full px-6 py-4 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl transition-all font-serif font-bold text-lg outline-none"
                />
              </div>

              <div class="space-y-3">
                <div class="flex justify-between items-center">
                  <label
                    for="termination_clause"
                    class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                  >
                    Termination Clause
                  </label>
                  <label class="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      name="binding_termination_clause"
                      checked={bm.termination_clause === true}
                      class="w-4 h-4 cursor-pointer accent-rose-500"
                    />
                    <span class="text-[10px] font-bold uppercase tracking-widest text-rose-500 group-hover:text-rose-400 transition-colors">
                      Set Binding
                    </span>
                  </label>
                </div>
                <input
                  type="text"
                  id="termination_clause"
                  name="termination_clause"
                  value={data.termination_clause || ""}
                  class="w-full px-6 py-4 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl transition-all font-serif font-bold text-lg outline-none"
                />
              </div>
            </div>

            {/* Form Actions */}
            <div class="sticky bottom-0 z-20 -mx-4 px-4 py-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] flex gap-3 sm:gap-6 justify-end border-t border-border/50 mt-8 bg-background/95 backdrop-blur-xl md:static md:mx-0 md:px-0 md:py-0 md:pb-0 md:bg-transparent md:backdrop-blur-none">
              <a
                href={`/mou/${data.mou_id}`}
                class="btn bg-transparent border border-border text-foreground hover:bg-border/30 rounded-xl sm:rounded-full px-5 sm:px-8 py-3 flex-1 sm:flex-none text-center"
              >
                Cancel
              </a>
              <button
                type="submit"
                class="btn rounded-xl sm:rounded-full px-5 sm:px-8 py-3 flex-1 sm:flex-none"
              >
                Save Parameters
              </button>
            </div>
          </form>
        </div>
      </div>
    </AppLayout>
  );
}
