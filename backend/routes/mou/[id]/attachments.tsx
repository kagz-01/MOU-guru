// routes/mou/[id]/attachments.tsx
import { Handlers, PageProps } from "$fresh/server.ts";
import { getAccessibleMOUById } from "../../../../database/models/mou.ts";
import { MOU } from "../../../../database/models/mou.ts";
import {
  Attachment,
  deleteAttachment,
  getAttachmentsByMOU,
} from "../../../../database/models/attachment.ts";
import { getUserById } from "../../../../database/models/user.ts";

type AttachmentWithUser = Attachment & {
  uploaded_by_name: string;
};

type PageData = {
  mou: MOU;
  attachments: AttachmentWithUser[];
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

    const attachments = await getAttachmentsByMOU(mouId);

    // Get uploader names
    const attachmentsWithUser: AttachmentWithUser[] = [];
    for (const attachment of attachments) {
      const user = await getUserById(attachment.uploaded_by.toString());
      attachmentsWithUser.push({
        ...attachment,
        uploaded_by_name: user ? user.full_name : "Unknown",
      });
    }

    return ctx.render({
      mou,
      attachments: attachmentsWithUser,
    });
  },

  async POST(req, ctx) {
    const { id } = ctx.params;
    const form = await req.formData();

    const action = form.get("action")?.toString();

    if (action === "delete") {
      const attachmentId = Number(form.get("attachment_id"));
      await deleteAttachment(attachmentId);
    }

    return new Response("", {
      status: 303,
      headers: { Location: `/mou/${id}/attachments` },
    });
  },
};

import AppLayout from "../../../components/AppLayout.tsx";
import MouPageTabs from "../../../components/MouPageTabs.tsx";

export default function MOUAttachments({ data, state }: PageProps<PageData>) {
  const { mou, attachments } = data;

  const getCategoryColor = (category: string) => {
    switch (category) {
      case "Signed":
        return "bg-emerald-500/10 text-emerald-500 border border-emerald-500/20";
      case "Draft":
        return "bg-amber-500/10 text-amber-500 border border-amber-500/20";
      case "Amendment":
        return "bg-rose-500/10 text-rose-500 border border-rose-500/20";
      default:
        return "bg-primary/10 text-primary border border-primary/20";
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
            <MouPageTabs mouId={`${mou.mou_id}`} active="Documents" />
          </div>

          <header class="mb-12 border-b border-border/50 pb-8">
            <h1 class="text-4xl md:text-5xl font-serif font-black text-foreground tracking-wide">
              Protocol Documentation
            </h1>
            <p class="text-muted-foreground mt-2 text-lg font-bold">
              Securely stored artifacts and addendums for {mou.title}
            </p>
          </header>

          <div class="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Documents Column */}
            <div class="lg:col-span-2 space-y-8">
              <div class="flex items-center justify-between mb-4">
                <h2 class="text-xl font-bold text-foreground">Current Files</h2>
                <div class="px-3 py-1 bg-background/50 border border-border/50 rounded-full text-xs font-mono text-muted-foreground font-bold">
                  {attachments.length} STORED
                </div>
              </div>

              {attachments.length === 0
                ? (
                  <div class="glass-card p-12 text-center text-muted-foreground font-bold">
                    No documents have been uploaded for this protocol yet.
                  </div>
                )
                : (
                  <div class="space-y-4">
                    {attachments.map((attachment) => (
                      <div
                        key={attachment.attachment_id}
                        class="glass-card p-6 flex flex-col md:flex-row md:items-center gap-6 group hover:border-primary/50 transition-colors"
                      >
                        <div class="w-12 h-12 rounded-xl bg-primary/10 text-primary flex items-center justify-center shrink-0">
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
                              d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                            />
                          </svg>
                        </div>

                        <div class="flex-1 space-y-2">
                          <div class="flex flex-wrap items-center gap-3">
                            <span
                              class={`text-[10px] font-bold uppercase tracking-widest px-3 py-1 rounded-full ${
                                getCategoryColor(attachment.category)
                              }`}
                            >
                              {attachment.category} (v{attachment.version})
                            </span>
                            <span class="text-xs font-mono text-muted-foreground font-bold">
                              {new Date(attachment.uploaded_at)
                                .toLocaleDateString()}
                            </span>
                          </div>
                          <a
                            href={attachment.storage_url}
                            target="_blank"
                            class="block text-lg font-bold text-foreground group-hover:text-primary transition-colors"
                          >
                            {attachment.file_name}
                          </a>
                          <div class="flex items-center gap-2 pt-1">
                            <span class="text-[10px] text-muted-foreground uppercase tracking-widest font-bold">
                              Uploaded by {attachment.uploaded_by_name}
                            </span>
                          </div>
                        </div>

                        <div class="shrink-0 border-t md:border-t-0 md:border-l border-border/50 pt-4 md:pt-0 md:pl-4">
                          <form method="POST">
                            <input type="hidden" name="action" value="delete" />
                            <input
                              type="hidden"
                              name="attachment_id"
                              value={attachment.attachment_id}
                            />
                            <button
                              type="submit"
                              class="w-full px-4 py-2 border border-rose-500/20 text-rose-500 hover:bg-rose-500/10 rounded-lg text-xs font-bold uppercase tracking-widest transition-colors flex items-center gap-2 justify-center"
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
                                  d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                                />
                              </svg>
                              Remove
                            </button>
                          </form>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
            </div>

            {/* Upload Column */}
            <div class="lg:col-span-1">
              <div class="sticky top-8">
                <h2 class="text-xl font-bold text-foreground mb-4">
                  Upload Document
                </h2>
                <form
                  action={`/api/attachments/upload/${mou.mou_id}`}
                  method="POST"
                  enctype="multipart/form-data"
                  class="glass-card p-6 space-y-5"
                >
                  <div class="space-y-2">
                    <label
                      for="file"
                      class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground block"
                    >
                      Select File *
                    </label>
                    <div class="relative w-full">
                      <input
                        type="file"
                        id="file"
                        name="file"
                        required
                        class="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                      />
                      <div class="w-full px-4 py-8 border-2 border-dashed border-border/50 hover:border-primary/50 bg-background/50 rounded-xl flex flex-col items-center justify-center gap-2 transition-colors">
                        <svg
                          class="w-8 h-8 text-muted-foreground"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            stroke-linecap="round"
                            stroke-linejoin="round"
                            stroke-width="2"
                            d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12"
                          />
                        </svg>
                        <span class="text-xs font-bold text-muted-foreground">
                          Click to browse or drag file here
                        </span>
                      </div>
                    </div>
                  </div>

                  <div class="space-y-1">
                    <label
                      for="category"
                      class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Document Category *
                    </label>
                    <select
                      id="category"
                      name="category"
                      required
                      class="w-full px-4 py-3 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl font-bold text-sm outline-none"
                    >
                      <option value="Draft">Draft</option>
                      <option value="Signed">Signed</option>
                      <option value="Annex">Annex</option>
                      <option value="Amendment">Amendment</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>

                  <div class="space-y-1">
                    <label
                      for="version"
                      class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground"
                    >
                      Version *
                    </label>
                    <input
                      type="number"
                      id="version"
                      name="version"
                      min="1"
                      value="1"
                      required
                      class="w-full px-4 py-3 bg-background/50 border border-border/50 focus:border-primary focus:ring-1 focus:ring-primary rounded-xl font-mono text-sm outline-none"
                    />
                  </div>

                  <button type="submit" class="w-full btn rounded-xl py-3 mt-4">
                    Upload Document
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
