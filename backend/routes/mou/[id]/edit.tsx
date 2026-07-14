// routes/mou/[id]/edit.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import { getMOUById, updateMOU } from "../../../../database/models/mou.ts";
import { MOU } from "../../../../database/models/mou.ts";
import AppLayout from "../../../../frontend/components/AppLayout.tsx";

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
  if (!data) return <div>MOU Not found</div>;

  const bm = data.binding_metadata || {};

  return (
    <AppLayout
      user={state.user as { name: string; role: string } | undefined}
      active="mous"
    >
      <div class="max-w-4xl mx-auto py-8">
        {/* Navigation & Header */}
        <div class="mb-8">
          <a
            href={`/mou/${data.mou_id}`}
            class="text-xs font-bold uppercase tracking-widest text-muted-foreground hover:text-foreground transition-colors"
          >
            ← Discard and Retreat
          </a>
        </div>

        <div class="mb-10 border-b-4 border-foreground pb-8">
          <span class="text-xs font-black font-mono text-muted-foreground uppercase tracking-widest bg-muted px-2 py-1 border border-border">
            REF // {data.reference_no}
          </span>
          <h1 class="text-4xl md:text-5xl font-extrabold font-serif tracking-tighter uppercase leading-none mt-4">
            Re-Draft parameters
          </h1>
          <p class="text-muted-foreground mt-2 text-sm uppercase tracking-wider">
            Edit MOU clauses and modify enforceability bounds.
          </p>
        </div>

        <form
          method="POST"
          class="border-4 border-foreground p-8 md:p-12 space-y-8 bg-background shadow-[8px_8px_0px_0px_currentColor]"
        >
          {/* Title */}
          <div class="space-y-2">
            <label
              for="title"
              class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground"
            >
              Strategic Designation *
            </label>
            <input
              type="text"
              id="title"
              name="title"
              value={data.title}
              required
              class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-serif text-xl"
            />
          </div>

          {/* Dates */}
          <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div class="space-y-2">
              <label
                for="start_date"
                class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground"
              >
                Initiation Date *
              </label>
              <input
                type="date"
                id="start_date"
                name="start_date"
                value={data.start_date.toISOString().split("T")[0]}
                required
                class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-mono text-lg"
              />
            </div>

            <div class="space-y-2">
              <label
                for="end_date"
                class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground"
              >
                Termination Date *
              </label>
              <input
                type="date"
                id="end_date"
                name="end_date"
                value={data.end_date.toISOString().split("T")[0]}
                required
                class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-mono text-lg"
              />
            </div>
          </div>

          {/* Status */}
          <div class="space-y-2">
            <label
              for="status"
              class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground"
            >
              Protocol Status
            </label>
            <select
              id="status"
              name="status"
              class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-bold uppercase tracking-wider text-sm"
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
                class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground"
              >
                Strategic Overview & Intent
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="binding_description"
                  checked={bm.description === true}
                  class="w-4 h-4 cursor-pointer"
                />
                <span class="text-[10px] font-black uppercase tracking-widest text-rose-500">
                  Set Binding
                </span>
              </label>
            </div>
            <textarea
              id="description"
              name="description"
              rows={5}
              class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-serif text-lg resize-none"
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
                  class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground"
                >
                  Governing Law
                </label>
                <label class="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="binding_governing_law"
                    checked={bm.governing_law === true}
                    class="w-4 h-4 cursor-pointer"
                  />
                  <span class="text-[10px] font-black uppercase tracking-widest text-rose-500">
                    Set Binding
                  </span>
                </label>
              </div>
              <input
                type="text"
                id="governing_law"
                name="governing_law"
                value={data.governing_law || ""}
                class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-serif text-lg"
              />
            </div>

            <div class="flex items-end pb-2">
              <div class="relative flex items-center p-4 border-2 border-border bg-transparent w-full hover:border-foreground cursor-pointer transition-colors group">
                <input
                  type="checkbox"
                  id="confidentiality"
                  name="confidentiality"
                  checked={data.confidentiality_level === "confidential"}
                  class="w-6 h-6 outline-none bg-transparent border-2 border-foreground accent-primary cursor-pointer"
                />
                <label
                  htmlFor="confidentiality"
                  class="ml-4 block text-xs font-black uppercase tracking-widest flex-1 cursor-pointer group-hover:text-primary transition-colors"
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
                class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground"
              >
                IP Directives
              </label>
              <label class="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  name="binding_ip_terms"
                  checked={bm.ip_terms === true}
                  class="w-4 h-4 cursor-pointer"
                />
                <span class="text-[10px] font-black uppercase tracking-widest text-rose-500">
                  Set Binding
                </span>
              </label>
            </div>
            <textarea
              id="ip_terms"
              name="ip_terms"
              rows={4}
              class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-serif text-lg resize-none"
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
                  class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground"
                >
                  Renewal Matrix
                </label>
                <label class="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="binding_renewal_terms"
                    checked={bm.renewal_terms === true}
                    class="w-4 h-4 cursor-pointer"
                  />
                  <span class="text-[10px] font-black uppercase tracking-widest text-rose-500">
                    Set Binding
                  </span>
                </label>
              </div>
              <input
                type="text"
                id="renewal_terms"
                name="renewal_terms"
                value={data.renewal_terms || ""}
                class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-serif text-lg"
              />
            </div>

            <div class="space-y-3">
              <div class="flex justify-between items-center">
                <label
                  for="termination_clause"
                  class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground"
                >
                  Termination Clause
                </label>
                <label class="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    name="binding_termination_clause"
                    checked={bm.termination_clause === true}
                    class="w-4 h-4 cursor-pointer"
                  />
                  <span class="text-[10px] font-black uppercase tracking-widest text-rose-500">
                    Set Binding
                  </span>
                </label>
              </div>
              <input
                type="text"
                id="termination_clause"
                name="termination_clause"
                value={data.termination_clause || ""}
                class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-serif text-lg"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div class="flex justify-end gap-6 pt-4 border-t-2 border-border">
            <a
              href={`/mou/${data.mou_id}`}
              class="btn-outline px-8 py-4 text-center"
            >
              Cancel
            </a>
            <button
              type="submit"
              class="btn bg-foreground text-background border-foreground hover:bg-transparent hover:text-foreground shadow-[6px_6px_0px_0px_currentColor] px-10 py-4"
            >
              Save Parameters
            </button>
          </div>
        </form>
      </div>
    </AppLayout>
  );
}

