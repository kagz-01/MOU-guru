import { useEffect, useState } from "preact/hooks";
import { Bot } from "lucide-preact";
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
  // Remove leading prompt-like paragraphs/headings from AI-generated HTML
  function filterTopPromptParagraphs(html: string | undefined | null) {
    if (!html) return html ?? "";
    try {
      const div = document.createElement("div");
      div.innerHTML = String(html);

      function looksLikePrompt(el: Element) {
        const text = (el.textContent || "").trim();
        if (!text) return true;
        const lower = text.toLowerCase();
        if (
          lower.startsWith("auto-generated") || lower.startsWith("generated") ||
          lower.includes("please review") || lower.includes("auto generated") ||
          lower.startsWith("this is an auto-generated") ||
          lower.startsWith("generated mou") ||
          lower.startsWith("auto-generated mou")
        ) return true;
        if (text.length < 40 && /^[A-Z\s0-9\-\[\]]+$/.test(text)) return true;
        if (/^\[?generated|auto[- ]generated|draft\]?[:\-]?/i.test(text)) {
          return true;
        }
        return false;
      }

      // Remove leading nodes while they match the prompt heuristics
      while (div.firstElementChild) {
        const el = div.firstElementChild;
        const tag = (el.tagName || "").toLowerCase();
        if (
          ["p", "h1", "h2", "h3", "div", "header"].includes(tag) &&
          looksLikePrompt(el)
        ) {
          div.removeChild(el);
          continue;
        }
        break;
      }

      return div.innerHTML;
    } catch (e) {
      return html ?? "";
    }
  }
  const [activeCategory, setActiveCategory] = useState(
    MOU_TEMPLATE_CATEGORIES[0].id,
  );
  const [libraryTab, setLibraryTab] = useState<"marketplace" | "organization">(
    "marketplace",
  );
  const [pending, setPending] = useState<TemplatePreviewState | null>(null);
  const [remoteTemplates, setRemoteTemplates] = useState<MouTemplate[] | null>(
    null,
  );
  const [workspaceTemplates, setWorkspaceTemplates] = useState<MouTemplate[]>(
    [],
  );
  const [useAi, setUseAi] = useState(true);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGeneratingAi, setIsGeneratingAi] = useState(false);
  const [aiGenerateError, setAiGenerateError] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [saveInProgress, setSaveInProgress] = useState(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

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
    try {
      const fromWindow = (window as RemoteTemplateWindow)
        .__REMOTE_TEMPLATES__;
      if (fromWindow && Array.isArray(fromWindow)) {
        setRemoteTemplates(fromWindow.map(mapApiTemplate));
      } else {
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
            console.warn("Failed to load public templates");
          }
        })();
      }

      // Always fetch workspace templates
      (async () => {
        try {
          const res = await fetch("/api/templates?visibility=workspace");
          if (!res.ok) return;
          const json = await res.json();
          if (json && json.templates) {
            setWorkspaceTemplates((json.templates as Record<string, unknown>[])
              .map(mapApiTemplate));
          }
        } catch {
          console.warn("Failed to load workspace templates");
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

  const generateAiDraft = async () => {
    setAiGenerateError(null);
    if (!aiPrompt.trim()) {
      setAiGenerateError(
        "Please provide a brief description for the AI draft.",
      );
      return;
    }

    setIsGeneratingAi(true);
    try {
      const res = await fetch("/api/templates/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt.trim() }),
      });

      const payload = await res.json();
      if (!res.ok) {
        throw new Error(
          payload.message || payload.error || "AI generation failed.",
        );
      }

      const generated = payload.template;
      if (!generated || !generated.content_html) {
        throw new Error("AI returned an invalid draft.");
      }

      const aiTemplate: MouTemplate = {
        id: `ai-${Date.now()}`,
        title: String(generated.title || "AI Draft"),
        description: String(generated.description || "AI generated MOU draft."),
        icon: "ai-bot",
        data: {
          title: String(generated.title || "AI Draft"),
          description: String(
            generated.description || "AI generated MOU draft.",
          ),
          category: String(generated.category || "Generated"),
          content_html: String(generated.content_html),
          source_template_id: undefined,
        },
      };

      setPending({
        template: aiTemplate,
        label: "AI Draft",
        immediateUse: true,
      });
      setIsAiModalOpen(false);
    } catch (err) {
      setAiGenerateError(
        err instanceof Error ? err.message : "AI generation failed.",
      );
    } finally {
      setIsGeneratingAi(false);
    }
  };

  const categoryTemplates = MOU_TEMPLATE_CATEGORIES.find(
    (c) => c.id === activeCategory,
  )?.templates || [];
  const publicTemplates = remoteTemplates ?? [];

  // Filter templates based on search query
  const filteredTemplates = searchQuery.trim()
    ? categoryTemplates.filter((t) =>
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase())
    )
    : categoryTemplates;

  const filteredPublicTemplates = searchQuery.trim()
    ? publicTemplates.filter((t) =>
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase())
    )
    : publicTemplates;

  const currentPreview = pending?.previewMode === "ai" && pending?.aiStructured
    ? pending.aiStructured
    : pending?.importedData || pending?.template?.data;

  return (
    <div
      class="space-y-12 animate-in fade-in duration-500"
      aria-label="Template Gallery"
    >
      <div class="text-center max-w-3xl mx-auto pt-6">
        <h1 class="text-4xl md:text-5xl font-black font-serif tracking-tight text-foreground mb-4">
          Agreement Creation Hub
        </h1>
        <p class="text-muted-foreground text-lg">
          Select a standardized protocol framework, draft with AI, or upload an
          existing document.
        </p>
      </div>

      {/* Creation Hub Grid */}
      <div class="grid grid-cols-1 md:grid-cols-3 gap-6 max-w-6xl mx-auto px-4">
        {/* AI Draft Card */}
        <div class="group relative overflow-hidden rounded-[2rem] border border-border/20 bg-background/50 hover:bg-background/80 hover:border-primary/40 p-8 transition-all flex flex-col shadow-sm hover:shadow-2xl hover:shadow-primary/5 backdrop-blur-xl">
          <div class="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          </div>
          <div class="w-16 h-16 rounded-full bg-background flex items-center justify-center mb-6 text-3xl group-hover:scale-110 transition-transform shadow-inner shadow-primary/10 relative z-10 border border-border/40">
            🤖
          </div>
          <h3 class="font-bold text-xl text-foreground mb-2 relative z-10">
            Draft with AI
          </h3>
          <p class="text-sm text-muted-foreground relative z-10 mb-6">
            Describe your agreement and let our AI generate a structured draft.
          </p>
          <div class="relative z-10 flex flex-col gap-3 mt-auto w-full">
            <button
              type="button"
              onClick={() => setIsAiModalOpen(true)}
              class="w-full px-5 py-3 rounded-full bg-primary text-primary-foreground font-bold text-sm uppercase tracking-widest hover:bg-primary/90 transition-all shadow-lg hover:shadow-xl"
            >
              Open AI Drafter
            </button>
          </div>
        </div>

        {/* Upload Document Card */}
        <label class="group relative overflow-hidden rounded-[2rem] border border-border/20 bg-background/50 hover:bg-background/80 hover:border-primary/40 p-8 transition-all flex flex-col cursor-pointer shadow-sm hover:shadow-2xl hover:shadow-primary/5 backdrop-blur-xl text-center items-center">
          <input
            id="template-upload"
            type="file"
            accept=".txt,.md,.pdf,.docx,.doc,.odt,.rtf"
            class="hidden"
            onChange={async (e) => {
              const file = (e.target as HTMLInputElement).files?.[0];
              if (!file) return;

              setUploadError(null);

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
                  setUploadError(data.error || "Failed to parse file.");
                  return;
                }

                const structured = data.structured ?? null;
                const aiStructured = data.ai_structured ?? null;

                setPending({
                  importedData: structured || {
                    ...emptyTemplateData,
                    title: `Imported: ${file.name.replace(/\.[^/.]+$/, "")}`,
                    content_html: data.content || "",
                  },
                  aiStructured,
                  ai_error: data.ai_error || null,
                  label: file.name,
                  previewMode: aiStructured ? "ai" : "heuristic",
                });
              } catch (err) {
                console.error(err);
                setUploadError("Failed to parse file. Please try again.");
              }
            }}
          />
          <div class="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          </div>
          <div class="w-16 h-16 rounded-full bg-background flex items-center justify-center mb-6 text-3xl group-hover:scale-110 transition-transform shadow-inner shadow-primary/10 relative z-10 border border-border/40">
            📄
          </div>
          <h3 class="font-bold text-xl text-foreground mb-2 relative z-10">
            Upload Local File
          </h3>
          <p class="text-sm text-muted-foreground relative z-10 mb-2 w-full text-left">
            Browse your system to import an existing MOU or agreement.
          </p>
          <p class="text-xs text-muted-foreground relative z-10 mb-2 w-full text-left">
            Use searchable PDF, DOCX, or legacy .doc files. Scanned PDFs need
            OCR.
          </p>
          <p class="text-xs text-primary relative z-10 mb-4 w-full text-left">
            <a
              href="https://www.google.com/search?q=ocr+pdf+converter"
              target="_blank"
              rel="noreferrer"
              class="underline hover:text-primary-foreground"
            >
              Need OCR? Convert your scanned PDF into searchable text.
            </a>
          </p>
          <div class="relative z-10 flex items-center justify-center gap-3 p-4 rounded-xl bg-background border border-border/10 mb-4 w-full">
            <label class="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={useAi}
                onChange={() => setUseAi(!useAi)}
                class="h-4 w-4 rounded border-border text-primary focus:ring-primary/50 cursor-pointer"
              />
              <span class="text-sm font-semibold text-foreground">
                Normalize via AI
              </span>
            </label>
          </div>
          {uploadError && (
            <p class="mt-4 text-sm font-semibold text-rose-400 relative z-10 w-full text-left">
              {uploadError}
            </p>
          )}
          <div class="mt-auto relative z-10 text-center w-full">
            <span class="inline-block px-5 py-3 rounded-full bg-primary text-primary-foreground font-bold text-sm uppercase tracking-widest hover:bg-primary/90 transition-all shadow-lg shadow-primary/10 hover:shadow-xl w-full">
              Upload & Preview
            </span>
          </div>
        </label>

        {/* Blank Canvas Card */}
        <div class="group relative overflow-hidden rounded-[2rem] border border-border/20 bg-background/50 hover:bg-background/80 hover:border-primary/40 p-8 transition-all flex flex-col shadow-sm hover:shadow-2xl hover:shadow-primary/5 backdrop-blur-xl text-center items-center">
          <div class="absolute inset-0 bg-gradient-to-br from-primary/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
          </div>
          <div class="w-16 h-16 rounded-full bg-background flex items-center justify-center mb-6 text-3xl group-hover:scale-110 transition-transform shadow-inner shadow-primary/10 relative z-10 border border-border/40">
            📝
          </div>
          <h3 class="font-bold text-xl text-foreground mb-2 relative z-10">
            Start Blank
          </h3>
          <p class="text-sm text-muted-foreground relative z-10 mb-8 w-full text-left">
            Open a fresh MOU editor with an empty draft canvas.
          </p>
          <div class="mt-auto relative z-10 text-center w-full">
            <button
              type="button"
              onClick={() => applyImported(emptyTemplateData)}
              class="w-full px-5 py-3 rounded-full bg-foreground text-background font-bold text-sm uppercase tracking-widest hover:bg-foreground/90 transition-all shadow-lg hover:shadow-xl"
            >
              Initialize Agreement
            </button>
          </div>
        </div>
      </div>

      <div class="max-w-7xl mx-auto px-4 border-t-2 border-border/10 pt-12">
        <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 class="text-2xl font-black font-serif tracking-tight text-foreground">
              Template Libraries
            </h2>
            <p class="text-muted-foreground text-sm mt-1">
              Browse pre-configured protocols
            </p>
          </div>
          <div class="flex p-1 bg-background/50 backdrop-blur border border-border/20 rounded-full">
            <button
              type="button"
              onClick={() => setLibraryTab("marketplace")}
              class={`px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all ${
                libraryTab === "marketplace"
                  ? "bg-primary text-primary-foreground shadow-md"
                  : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"
              }`}
            >
              Marketplace
            </button>
            <button
              type="button"
              onClick={() => setLibraryTab("organization")}
              class={`px-6 py-2 rounded-full text-xs font-bold uppercase tracking-widest transition-all ${
                libraryTab === "organization"
                  ? "bg-foreground text-background shadow-md"
                  : "text-muted-foreground hover:text-foreground hover:bg-foreground/5"
              }`}
            >
              My Organization
            </button>
          </div>
        </div>

        {libraryTab === "marketplace"
          ? (
            <div class="flex flex-col md:flex-row gap-8">
              {/* Sidebar Categories */}
              <div class="w-full md:w-64 flex-shrink-0 space-y-2">
                {MOU_TEMPLATE_CATEGORIES.map((cat) => (
                  <button
                    type="button"
                    key={cat.id}
                    onClick={() => setActiveCategory(cat.id)}
                    class={`w-full text-left px-5 py-3 rounded-2xl transition-all text-sm font-semibold ${
                      activeCategory === cat.id
                        ? "bg-primary/20 text-primary border border-primary/30"
                        : "text-muted-foreground hover:bg-foreground/5 border border-transparent"
                    }`}
                  >
                    {cat.title}
                  </button>
                ))}
              </div>

              {/* Template Grid */}
              <div class="flex-1">
                {/* Search Input */}
                <div class="mb-6">
                  <div class="relative">
                    <svg
                      class="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground"
                      fill="none"
                      viewBox="0 0 24 24"
                      stroke="currentColor"
                    >
                      <path
                        stroke-linecap="round"
                        stroke-linejoin="round"
                        stroke-width="2"
                        d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                      />
                    </svg>
                    <input
                      type="text"
                      placeholder="Search templates..."
                      value={searchQuery}
                      onInput={(e) =>
                        setSearchQuery((e.target as HTMLInputElement).value)}
                      class="w-full pl-10 pr-4 py-3 bg-background/50 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:outline-none transition-all text-sm"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        class="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        ×
                      </button>
                    )}
                  </div>
                </div>

                <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {filteredTemplates.map((template) => (
                    <div
                      key={template.id}
                      onClick={() => applyTemplate(template)}
                      class="backdrop-blur-xl group relative overflow-hidden rounded-[2rem] border border-border/20 bg-background/40 hover:border-primary/40 p-6 transition-all shadow-lg hover:shadow-xl hover:shadow-primary/10 cursor-pointer flex flex-col min-h-[12rem]"
                    >
                      <div class="flex items-start justify-between mb-5">
                        <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform shadow-inner shadow-primary/20 border border-primary/20">
                          {template.icon === "ai-bot"
                            ? <Bot class="w-5 h-5 text-primary" />
                            : template.icon}
                        </div>
                        <span class="text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-foreground/5 text-muted-foreground shrink-0 ml-2">
                          Standard
                        </span>
                      </div>
                      <h3 class="font-bold text-lg text-foreground mb-2 group-hover:text-primary transition-colors">
                        {template.title}
                      </h3>
                      <p class="text-xs text-muted-foreground/80 line-clamp-3 leading-relaxed mb-4">
                        {template.description}
                      </p>
                      <div class="mt-auto flex gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            applyTemplate(template);
                          }}
                          class="px-4 py-2 rounded-full bg-primary text-primary-foreground font-bold text-xs uppercase tracking-wider hover:bg-primary/90 transition-all"
                        >
                          Initialize Agreement
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPending({ template });
                          }}
                          class="px-4 py-2 rounded-full bg-background/50 border border-border/20 text-xs font-bold hover:bg-background hover:border-border/40 transition-all text-foreground"
                        >
                          Preview
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {/* No results message */}
                {searchQuery && filteredTemplates.length === 0 && (
                  <div class="text-center py-12">
                    <p class="text-muted-foreground text-sm">
                      No templates match "{searchQuery}". Try a different search
                      term.
                    </p>
                  </div>
                )}

                {filteredPublicTemplates.length > 0 && (
                  <div class="mt-12">
                    <h3 class="text-sm font-bold uppercase tracking-widest text-muted-foreground mb-4">
                      Community Public Templates
                    </h3>
                    <div class="grid grid-cols-1 xl:grid-cols-2 gap-4">
                      {filteredPublicTemplates.map((template) => (
                        <div
                          key={`public-${template.id}`}
                          onClick={() => applyTemplate(template)}
                          class="backdrop-blur-xl group relative overflow-hidden rounded-[2rem] border border-border/20 bg-background/40 hover:border-primary/40 p-6 transition-all shadow-lg hover:shadow-xl hover:shadow-primary/10 cursor-pointer flex flex-col min-h-[12rem]"
                        >
                          <div class="flex items-start justify-between mb-5">
                            <div class="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform shadow-inner shadow-primary/20 border border-primary/20">
                              {template.icon === "ai-bot"
                                ? <Bot class="w-5 h-5 text-primary" />
                                : template.icon}
                            </div>
                            <span class="text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0 ml-2">
                              Public
                            </span>
                          </div>
                          <h3 class="font-bold text-lg text-foreground mb-2 group-hover:text-primary transition-colors">
                            {template.title}
                          </h3>
                          <p class="text-xs text-muted-foreground/80 line-clamp-3 leading-relaxed mb-4">
                            {template.description}
                          </p>
                          <div class="mt-auto flex gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                applyTemplate(template);
                              }}
                              class="px-4 py-2 rounded-full bg-primary text-primary-foreground font-bold text-xs uppercase tracking-wider hover:bg-primary/90 transition-all"
                            >
                              Initialize Agreement
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setPending({ template });
                              }}
                              class="px-4 py-2 rounded-full bg-background/50 border border-border/20 text-xs font-bold hover:bg-background hover:border-border/40 transition-all text-foreground"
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
          )
          : (
            <div>
              {workspaceTemplates.length === 0
                ? (
                  <div class="text-center py-20 bg-background/20 rounded-[2rem] border-2 border-dashed border-border/40">
                    <div class="w-20 h-20 bg-background rounded-full flex items-center justify-center mx-auto mb-6 text-4xl shadow-inner border border-border/30">
                      🏢
                    </div>
                    <h3 class="text-xl font-bold mb-2 text-foreground">
                      No Organization Templates
                    </h3>
                    <p class="text-sm text-muted-foreground max-w-md mx-auto">
                      Your organization does not have any standardized templates
                      saved yet. Create a new agreement and save it as a
                      Workspace Template to share it with your team.
                    </p>
                  </div>
                )
                : (
                  <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {workspaceTemplates.map((template) => (
                      <div
                        key={`org-${template.id}`}
                        onClick={() => applyTemplate(template)}
                        class="backdrop-blur-xl group relative overflow-hidden rounded-[2rem] border border-border/20 bg-foreground/5 hover:border-primary/40 p-6 transition-all shadow-lg hover:shadow-xl hover:shadow-primary/10 cursor-pointer flex flex-col min-h-[12rem]"
                      >
                        <div class="flex items-start justify-between mb-5">
                          <div class="w-12 h-12 rounded-full bg-background flex items-center justify-center text-xl shrink-0 group-hover:scale-110 transition-transform shadow-inner shadow-primary/10 border border-border/20">
                            {template.icon || "🏢"}
                          </div>
                          <span class="text-[9px] font-bold uppercase tracking-widest px-3 py-1 rounded-full bg-foreground text-background shrink-0 ml-2">
                            Workspace
                          </span>
                        </div>
                        <h3 class="font-bold text-lg text-foreground mb-2 group-hover:text-primary transition-colors">
                          {template.title}
                        </h3>
                        <p class="text-xs text-muted-foreground/80 line-clamp-3 leading-relaxed mb-4">
                          {template.description}
                        </p>
                        <div class="mt-auto flex gap-2">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              applyTemplate(template);
                            }}
                            class="px-4 py-2 rounded-full bg-foreground text-background font-bold text-xs uppercase tracking-wider hover:bg-foreground/90 transition-all"
                          >
                            Initialize Agreement
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPending({ template });
                            }}
                            class="px-4 py-2 rounded-full bg-background border border-border/20 text-xs font-bold hover:bg-background/50 transition-all text-foreground"
                          >
                            Preview
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
            </div>
          )}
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
                __html: filterTopPromptParagraphs(
                  currentPreview?.content_html ||
                    pending.template?.data.content_html ||
                    "<p>No preview available</p>",
                ),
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
                      applyImported(currentPreview as MouFormData);
                    }
                    setPending(null);
                  }}
                  class="px-4 py-2 rounded bg-primary text-primary-foreground font-bold text-sm uppercase tracking-widest hover:bg-primary/90 transition-all"
                >
                  Initialize Agreement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* AI Drafter Modal */}
      {isAiModalOpen && (
        <div class="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-md animate-fade-in">
          <div class="bg-background/90 rounded-[2rem] border border-border/20 p-8 w-[min(900px,92%)] shadow-2xl relative overflow-hidden">
            <div class="absolute inset-0 bg-gradient-to-br from-accent/5 to-transparent opacity-50 pointer-events-none">
            </div>

            <div class="relative z-10 space-y-8">
              <div class="flex items-start justify-between mb-4">
                <div class="space-y-2">
                  <span class="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.35em] text-primary">
                    <span>AI PROMPT</span>
                  </span>
                  <h3 class="text-3xl md:text-4xl font-black tracking-tight text-foreground max-w-3xl">
                    Tell us the deal and we’ll draft the first MOU for you.
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAiModalOpen(false)}
                  class="w-10 h-10 flex items-center justify-center rounded-full bg-background/20 hover:bg-background/40 transition-colors"
                >
                  ✕
                </button>
              </div>

              <div class="grid gap-4 bg-background/50 rounded-2xl p-5 border border-border/10">
                <div class="flex items-start gap-3">
                  <span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-primary/10 text-primary text-lg">
                    👤
                  </span>
                  <div class="rounded-3xl border border-border/10 bg-background px-4 py-3 text-sm text-foreground shadow-sm">
                    e.g. We are partnering to build a new AI data center in
                    Nairobi over the next 5 years. Outline the obligations for
                    both sides.
                  </div>
                </div>
                <div class="flex items-start gap-3">
                  <span class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent text-lg">
                    🤖
                  </span>
                  <div class="rounded-3xl border border-border/10 bg-background px-4 py-3 text-sm text-foreground shadow-sm">
                    I’ll draft a first agreement with clear objectives,
                    deliverables, timelines, and governance for your review.
                  </div>
                </div>
              </div>

              <div class="space-y-4">
                <textarea
                  value={aiPrompt}
                  onChange={(e) =>
                    setAiPrompt((e.target as HTMLTextAreaElement).value)}
                  placeholder="Type your prompt here... Be as specific as you like about the terms, parties, and scope."
                  class="w-full min-h-[16rem] resize-none rounded-[1.75rem] border border-border/30 bg-background/80 px-6 py-5 text-lg text-foreground focus:border-primary/50 focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all shadow-inner"
                />

                {aiGenerateError && (
                  <p class="text-sm text-rose-400 font-semibold">
                    {aiGenerateError}
                  </p>
                )}

                <div class="flex flex-col sm:flex-row sm:items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setAiPrompt("")}
                    class="px-6 py-3 rounded-full border border-border/20 bg-background text-sm font-semibold hover:bg-foreground/5 transition-all"
                  >
                    Clear prompt
                  </button>
                  <button
                    type="button"
                    onClick={generateAiDraft}
                    disabled={isGeneratingAi}
                    class="px-8 py-3 rounded-full bg-primary text-primary-foreground text-sm font-bold uppercase tracking-widest shadow-lg hover:shadow-primary/20 hover:bg-primary/90 transition-all disabled:opacity-50"
                  >
                    {isGeneratingAi ? "Generating..." : "Generate AI Draft"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
