import { useEffect, useState } from "preact/hooks";
import {
  emptyTemplateData,
  MOU_TEMPLATE_CATEGORIES,
  MouFormData,
  MouTemplate,
} from "../utils/templates.ts";

interface TemplateGalleryProps {
  onSelectTemplate: (data: MouFormData) => void;
}

type TemplatePreviewState = {
  label?: string;
  importedData?: MouFormData;
  aiStructured?: MouFormData | null;
  ai_error?: string | null;
  previewMode?: "ai" | "heuristic";
  template?: MouTemplate;
  immediateUse?: boolean;
};

type RemoteTemplateWindow = Window & {
  __REMOTE_TEMPLATES__?: Record<string, unknown>[];
};

export default function TemplateGallery(
  { onSelectTemplate }: TemplateGalleryProps,
) {
  const [activeCategory, setActiveCategory] = useState(
    MOU_TEMPLATE_CATEGORIES[0].id,
  );
  const [pending, setPending] = useState<TemplatePreviewState | null>(null);
  const [remoteTemplates, setRemoteTemplates] = useState<MouTemplate[] | null>(
    null,
  );
  const [useAi, setUseAi] = useState(false);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveInProgress, setSaveInProgress] = useState(false);

  const mapApiTemplate = (template: Record<string, unknown>): MouTemplate => {
    return {
      id: String(template.template_id ?? template.id ?? ""),
      title: String(template.title ?? "Untitled Template"),
      description: String(template.description ?? ""),
      icon: String(template.icon ?? "📄"),
      data: {
        title: String(template.title ?? "Untitled Template"),
        description: String(template.description ?? ""),
        category: String(template.category ?? "Generated"),
        content_html: String(template.content_html ?? template.data ?? ""),
        source_template_id: String(template.source_template_id ?? "") ||
          undefined,
      },
    };
  };

  useEffect(() => {
    // Prefer SSR-provided templates when available
    try {
      const fromWindow = (window as RemoteTemplateWindow)
        .__REMOTE_TEMPLATES__;
      if (fromWindow && Array.isArray(fromWindow)) {
        setRemoteTemplates(fromWindow.map(mapApiTemplate));
        return;
      }

      // otherwise fetch remotely
      (async () => {
        try {
          const res = await fetch("/api/templates?visibility=public");
          if (!res.ok) return;
          const json = await res.json();
          if (json && json.templates) {
            setRemoteTemplates((json.templates as Record<string, unknown>[])
              .map(mapApiTemplate));
          }
        } catch {
          console.warn("Failed to load remote templates");
        }
      })();
    } catch {
      // server-side render will not run this
    }
  }, []);

  const applyTemplate = (template: MouTemplate) => {
    const mergedData: MouFormData = {
      ...emptyTemplateData,
      ...template.data,
      binding_metadata: {
        ...emptyTemplateData.binding_metadata,
        ...(template.data.binding_metadata || {}),
      },
    };
    onSelectTemplate(mergedData);
  };

  const applyImported = (data: MouFormData) => {
    onSelectTemplate({ ...emptyTemplateData, ...data });
  };

  const categoryTemplates = MOU_TEMPLATE_CATEGORIES.find(
    (c) => c.id === activeCategory,
  )?.templates || [];
  const publicTemplates = remoteTemplates ?? [];

  const currentPreview = pending?.previewMode === "ai" && pending?.aiStructured
    ? pending.aiStructured
    : pending?.importedData || pending?.template?.data;

  return (
    <div
      class="space-y-8 animate-in fade-in duration-500"
      aria-label="Template Gallery"
    >
      <div>
        <h1 class="text-3xl font-black font-serif tracking-tight text-foreground mb-3">
          Select a Template
        </h1>
        <p class="text-muted-foreground text-lg max-w-2xl">
          Choose a standardized protocol framework tailored for the Kenyan
          market, or start from a blank canvas.
        </p>
      </div>

      <div class="flex flex-col md:flex-row gap-8">
        {/* Sidebar Categories */}
        <div class="w-full md:w-64 flex-shrink-0 space-y-2">
          {MOU_TEMPLATE_CATEGORIES.map((cat) => (
            <button
              type="button"
              key={cat.id}
              onClick={() => setActiveCategory(cat.id)}
              class={`w-full text-left px-5 py-3 rounded-full transition-all text-sm ${
                activeCategory === cat.id
                  ? "bg-primary/20 text-primary font-bold shadow-inner"
                  : "text-muted-foreground hover:bg-foreground/5 hover:text-foreground font-medium"
              }`}
            >
              {cat.title}
            </button>
          ))}
        </div>

        {/* Template Grid */}
        <div class="flex-1">
          <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Blank Canvas Card */}
            <div class="group relative overflow-hidden rounded-[2rem] border border-border/20 bg-background/5 hover:bg-background/20 hover:border-primary/40 p-6 transition-all flex flex-col justify-center items-center text-center min-h-[12rem] h-auto shadow-sm hover:shadow-xl hover:shadow-primary/5">
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
              </div>
              <div class="w-14 h-14 rounded-full bg-background flex items-center justify-center mb-4 text-2xl group-hover:scale-110 transition-transform shadow-inner shadow-primary/10 relative z-10 overflow-hidden">
                {/* decorative sparkle removed as requested */}
              </div>
              <h3 class="font-bold text-foreground mb-1 relative z-10">
                Start Blank (AI Assisted)
              </h3>
              <p class="text-xs text-muted-foreground relative z-10">
                Draft a custom MOU from scratch or use AI to generate terms.
              </p>
              <div class="mt-4 relative z-10">
                <button
                  type="button"
                  onClick={() => applyImported(emptyTemplateData)}
                  class="px-4 py-2 rounded-full bg-primary text-primary-foreground font-bold text-xs uppercase tracking-widest hover:bg-primary/90 transition-all"
                >
                  Open Blank Editor
                </button>
              </div>
            </div>

            {/* Upload Document Card */}
            <label class="group relative overflow-hidden rounded-[2rem] border border-border/20 bg-background/5 hover:bg-background/20 hover:border-primary/40 p-6 transition-all flex flex-col justify-center items-center text-center min-h-[12rem] h-auto shadow-sm hover:shadow-xl hover:shadow-primary/5">
              <input
                id="template-upload"
                type="file"
                accept=".txt,.md,.pdf,.docx"
                class="hidden"
                onChange={async (e) => {
                  const file = (e.target as HTMLInputElement).files?.[0];
                  if (!file) return;

                  try {
                    const formData = new FormData();
                    formData.append("file", file as Blob);
                    formData.append("use_ai", useAi ? "true" : "false");
                    const res = await fetch("/api/templates/parse", {
                      method: "POST",
                      body: formData,
                    });
                    const data = await res.json();
                    if (!res.ok) {
                      alert(data.error || "Failed to parse file");
                      return;
                    }

                    const structured = data.structured ?? null;
                    const aiStructured = data.ai_structured ?? null;

                    setPending({
                      importedData: structured || {
                        ...emptyTemplateData,
                        title: `Imported: ${
                          file.name.replace(/\.[^/.]+$/, "")
                        }`,
                        content_html: data.content || "",
                      },
                      aiStructured,
                      ai_error: data.ai_error || null,
                      label: file.name,
                      previewMode: aiStructured ? "ai" : "heuristic",
                    });
                  } catch (err) {
                    console.error(err);
                    alert("Failed to parse file. Please try again.");
                    return;
                  }
                }}
              />
              <div class="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
              </div>
              <div class="w-14 h-14 rounded-full bg-background flex items-center justify-center mb-4 text-2xl group-hover:scale-110 transition-transform shadow-inner shadow-primary/10 relative z-10">
                📄
              </div>
              <h3 class="font-bold text-foreground mb-1 relative z-10">
                Upload Local File
              </h3>
              <p class="text-xs text-muted-foreground relative z-10">
                Browse your system to import an existing MOU.
              </p>
              <div class="mt-3 relative z-10 flex items-center gap-3 text-xs">
                <label class="inline-flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={useAi}
                    onChange={() => setUseAi(!useAi)}
                    class="h-4 w-4"
                  />
                  <span class="text-muted-foreground">Use AI to normalize</span>
                </label>
              </div>
              <div class="mt-4 relative z-10">
                <button
                  type="button"
                  onClick={() =>
                    document.getElementById("template-upload")?.click()}
                  class="px-4 py-2 rounded-full bg-primary text-primary-foreground font-bold text-xs uppercase tracking-widest hover:bg-primary/90 transition-all"
                >
                  Upload & Preview
                </button>
              </div>
            </label>

            {/* Category Templates */}
            {categoryTemplates.map((template) => (
              <div
                key={template.id}
                onClick={() => applyTemplate(template)}
                class="backdrop-blur-xl group relative overflow-hidden rounded-[2rem] border border-border/20 bg-background/40 hover:border-primary/40 p-6 transition-all shadow-lg hover:shadow-xl hover:shadow-primary/10 cursor-pointer flex flex-col min-h-[12rem] h-auto"
              >
                <div class="flex items-start justify-between mb-5">
                  <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform shadow-inner shadow-primary/20">
                    {template.icon}
                  </div>
                  <span class="text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-foreground/5 text-muted-foreground shrink-0 ml-2">
                    Template
                  </span>
                </div>

                <h3 class="font-bold text-lg text-foreground mb-2 group-hover:text-primary transition-colors">
                  {template.title}
                </h3>
                <p class="text-xs text-muted-foreground/80 line-clamp-3 leading-relaxed">
                  {template.description}
                </p>

                <div class="mt-4 flex gap-2">
                  <button
                    type="button"
                    onClick={() => applyTemplate(template)}
                    class="px-3 py-2 rounded-full bg-primary text-primary-foreground font-bold text-xs uppercase tracking-wider hover:bg-primary/90 transition-all"
                  >
                    Use & Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => setPending({ template })}
                    class="px-3 py-2 rounded-full bg-background/20 border border-border/20 text-xs font-bold hover:bg-background/30 transition-all"
                  >
                    Preview
                  </button>
                </div>
              </div>
            ))}
            {publicTemplates.length > 0 && (
              <div class="mt-10">
                <div class="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h2 class="text-xl font-bold">Public Templates</h2>
                    <p class="text-sm text-muted-foreground">
                      Additional templates shared by the community.
                    </p>
                  </div>
                </div>
                <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {publicTemplates.map((template) => (
                    <div
                      key={`public-${template.id}`}
                      onClick={() => applyTemplate(template)}
                      class="backdrop-blur-xl group relative overflow-hidden rounded-[2rem] border border-border/20 bg-background/40 hover:border-primary/40 p-6 transition-all shadow-lg hover:shadow-xl hover:shadow-primary/10 cursor-pointer flex flex-col min-h-[12rem] h-auto"
                    >
                      <div class="flex items-start justify-between mb-5">
                        <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform shadow-inner shadow-primary/20">
                          {template.icon}
                        </div>
                        <span class="text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-foreground/5 text-muted-foreground shrink-0 ml-2">
                          Public
                        </span>
                      </div>

                      <h3 class="font-bold text-lg text-foreground mb-2 group-hover:text-primary transition-colors">
                        {template.title}
                      </h3>
                      <p class="text-xs text-muted-foreground/80 line-clamp-3 leading-relaxed">
                        {template.description}
                      </p>

                      <div class="mt-4 flex gap-2">
                        <button
                          type="button"
                          onClick={() => applyTemplate(template)}
                          class="px-3 py-2 rounded-full bg-primary text-primary-foreground font-bold text-xs uppercase tracking-wider hover:bg-primary/90 transition-all"
                        >
                          Use & Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setPending({ template })}
                          class="px-3 py-2 rounded-full bg-background/20 border border-border/20 text-xs font-bold hover:bg-background/30 transition-all"
                        >
                          Preview
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      {/* Load templates from API when available */}
      <script
        // deno-lint-ignore react-no-danger
        dangerouslySetInnerHTML={{
          __html: `
          (async function(){
            try{
              const res = await fetch('/api/templates?visibility=public');
              if(!res.ok) return;
              const json = await res.json();
              if(json && json.templates){
                // hydrate remoteTemplates via window.__REMOTE_TEMPLATES__ for island to pick up
                (window as any).__REMOTE_TEMPLATES__ = json.templates;
              }
            }catch(e){console.warn('failed to load templates', e)}
          })();
        `,
        }}
      />
      {pending && (
        <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div class="bg-background rounded-lg p-6 w-[min(800px,92%)] shadow-xl">
            <div class="flex items-center justify-between gap-4 mb-4">
              <h3 class="text-xl font-bold">
                {pending.label || pending.template?.title}
              </h3>
              {pending.aiStructured && (
                <div class="flex items-center gap-2 text-xs text-muted-foreground">
                  <button
                    type="button"
                    onClick={() =>
                      setPending({ ...pending, previewMode: "heuristic" })}
                    class={`px-3 py-2 rounded-full transition-all ${
                      pending.previewMode === "heuristic"
                        ? "bg-primary text-primary-foreground"
                        : "bg-background/20"
                    }`}
                  >
                    Heuristic
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setPending({ ...pending, previewMode: "ai" })}
                    class={`px-3 py-2 rounded-full transition-all ${
                      pending.previewMode === "ai"
                        ? "bg-primary text-primary-foreground"
                        : "bg-background/20"
                    }`}
                  >
                    AI Normalized
                  </button>
                </div>
              )}
            </div>
            {pending.ai_error && (
              <div class="rounded-lg border border-warn/20 bg-warn/10 p-3 mb-4 text-sm text-warn-foreground">
                AI normalization failed: {pending.ai_error}
              </div>
            )}
            {currentPreview && (
              <div class="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4 text-sm text-muted-foreground">
                <div class="rounded-lg border border-border/20 bg-background/50 p-4">
                  <p class="font-semibold text-foreground mb-2">
                    Preview Source
                  </p>
                  <p>
                    {pending.previewMode === "ai" && pending.aiStructured
                      ? "AI Normalized"
                      : pending.previewMode === "heuristic"
                      ? "Heuristic"
                      : "Template"}
                  </p>
                </div>
                <div class="rounded-lg border border-border/20 bg-background/50 p-4">
                  <p class="font-semibold text-foreground mb-2">Key fields</p>
                  <p>
                    <span class="font-medium">Title:</span>{" "}
                    {currentPreview.title || "Untitled"}
                  </p>
                  <p>
                    <span class="font-medium">Governing law:</span>{" "}
                    {currentPreview.governing_law || "Laws of Kenya"}
                  </p>
                  <p>
                    <span class="font-medium">Confidentiality:</span>{" "}
                    {currentPreview.confidentiality ? "Yes" : "No"}
                  </p>
                </div>
              </div>
            )}
            <div
              class="max-h-[60vh] overflow-y-auto mb-4 prose text-sm"
              // deno-lint-ignore react-no-danger
              dangerouslySetInnerHTML={{
                __html: currentPreview?.content_html ||
                  pending.template?.data.content_html ||
                  "<p>No preview available</p>",
              }}
            />
            <div class="space-y-3">
              {currentPreview && (
                <div class="flex items-center justify-between gap-3">
                  <button
                    type="button"
                    disabled={saveInProgress}
                    onClick={async () => {
                      if (!currentPreview) return;
                      setSaveInProgress(true);
                      setSaveStatus(null);

                      try {
                        const res = await fetch("/api/templates", {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({
                            title: currentPreview.title || "Untitled Template",
                            description: currentPreview.description ||
                              "Imported template",
                            category: currentPreview.category || "Generated",
                            content_html: currentPreview.content_html || "",
                            visibility: "private",
                            source_template_id: pending.template?.id || null,
                          }),
                        });

                        if (!res.ok) {
                          const result = await res.json().catch(() => null);
                          setSaveStatus(
                            result?.message || "Failed to save template",
                          );
                        } else {
                          setSaveStatus("Template saved to your library.");
                        }
                      } catch (err) {
                        console.error(err);
                        setSaveStatus("Failed to save template.");
                      } finally {
                        setSaveInProgress(false);
                      }
                    }}
                    class="px-4 py-2 rounded bg-emerald-500 text-white hover:bg-emerald-600 transition-all disabled:opacity-50"
                  >
                    {saveInProgress ? "Saving…" : "Save as Template"}
                  </button>
                  {saveStatus && (
                    <p class="text-sm text-muted-foreground">{saveStatus}</p>
                  )}
                </div>
              )}
              <div class="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPending(null)}
                  class="px-4 py-2 rounded bg-background/10 border"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (pending.immediateUse && pending.template) {
                      applyTemplate(pending.template);
                    } else if (pending.template) {
                      applyTemplate(pending.template);
                    } else if (currentPreview) {
                      applyImported(currentPreview);
                    }
                    setPending(null);
                  }}
                  class="px-4 py-2 rounded bg-primary text-primary-foreground"
                >
                  Open Editor
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
