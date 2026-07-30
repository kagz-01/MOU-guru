import { useEffect, useState } from "preact/hooks";

interface Template {
  template_id: string;
  title: string;
  description: string | null;
  category: string;
  visibility: "private" | "workspace" | "public";
  is_ai_generated: boolean;
  fork_count: number;
  owner_name: string;
  is_mine: boolean;
  created_at: string;
  updated_at: string;
}

interface TemplateLibraryProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called when user picks a template to use as starting point */
  onUseTemplate: (templateId: string, contentHtml: string) => void;
  /** Called when user wants to create a blank template */
  onCreateBlank: () => void;
}

const CATEGORIES = [
  "All",
  "NDA",
  "Partnership",
  "Service Agreement",
  "Loan",
  "Lease",
  "Employment",
  "General",
];
const VISIBILITY_TABS = [
  { id: "all", label: "All Templates" },
  { id: "public", label: "🌐 Public" },
  { id: "workspace", label: "🏢 Workspace" },
  { id: "private", label: "🔒 My Templates" },
] as const;

const VISIBILITY_BADGE: Record<string, string> = {
  public: "bg-primary/10 text-primary border-primary/20",
  workspace: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
  private: "bg-foreground/5 text-muted-foreground border-border/10",
};

export default function TemplateLibrary(
  { isOpen, onClose, onUseTemplate, onCreateBlank }: TemplateLibraryProps,
) {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeVisibility, setActiveVisibility] = useState<
    "all" | "public" | "workspace" | "private"
  >("all");
  const [activeCategory, setActiveCategory] = useState("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [newTemplateTitle, setNewTemplateTitle] = useState("");
  const [newTemplateCategory, _setNewTemplateCategory] = useState("General");
  const [selectedForDelete, setSelectedForDelete] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (isOpen) loadTemplates();
  }, [isOpen, activeVisibility]);

  const loadTemplates = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (activeVisibility !== "all") {
        params.set("visibility", activeVisibility);
      }
      const res = await fetch(`/api/templates?${params}`);
      if (res.ok) {
        const data = await res.json() as { templates: Template[] };
        setTemplates(data.templates || []);
      }
    } catch {
      console.error("Failed to load templates");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUseTemplate = async (template: Template) => {
    try {
      const res = await fetch(`/api/templates/${template.template_id}`);
      if (res.ok) {
        const data = await res.json() as { template: { content_html: string } };
        onUseTemplate(template.template_id, data.template.content_html);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleCreateTemplate = async () => {
    if (!newTemplateTitle.trim()) return;
    setIsCreating(true);
    try {
      const res = await fetch("/api/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: newTemplateTitle,
          category: newTemplateCategory,
          visibility: "private",
          content_html: "",
        }),
      });
      if (res.ok) {
        setNewTemplateTitle("");
        await loadTemplates();
        onCreateBlank();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteTemplate = async (templateId: string) => {
    try {
      await fetch(`/api/templates/${templateId}`, { method: "DELETE" });
      setSelectedForDelete(null);
      await loadTemplates();
    } catch (err) {
      console.error(err);
    }
  };

  if (!isOpen) return null;

  const filtered = templates.filter((t) => {
    const matchSearch = !searchQuery ||
      t.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (t.description || "").toLowerCase().includes(searchQuery.toLowerCase());
    const matchCat = activeCategory === "All" || t.category === activeCategory;
    return matchSearch && matchCat;
  });

  return (
    <div
      class="fixed inset-0 bg-foreground/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div class="bg-background border border-border/10 rounded-[2rem] shadow-2xl w-full max-w-4xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div class="flex items-center justify-between p-6 border-b border-border/10 bg-foreground/20 shrink-0">
          <div>
            <h2 class="text-xl font-serif font-bold text-foreground">
              📋 Template Library
            </h2>
            <p class="text-xs text-muted-foreground mt-1">
              Choose a starting point for your MOU
            </p>
          </div>
          <div class="flex items-center gap-3">
            <button
              type="button"
              onClick={onCreateBlank}
              class="px-5 py-2.5 text-xs font-bold bg-background/10 hover:bg-background/20 text-foreground rounded-full transition-all border border-border/10 shadow-sm"
            >
              ✍️ Blank MOU
            </button>
            <button
              type="button"
              onClick={onClose}
              class="text-muted-foreground hover:text-foreground text-xl transition-colors"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Visibility Tabs */}
        <div class="flex border-b border-border/10 shrink-0 overflow-x-auto">
          {VISIBILITY_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveVisibility(tab.id)}
              class={`px-4 py-3 text-xs font-bold uppercase tracking-wider whitespace-nowrap transition-all ${
                activeVisibility === tab.id
                  ? "border-b-2 border-primary text-primary"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div class="flex flex-1 overflow-hidden">
          {/* Category Sidebar */}
          <div class="w-44 border-r border-border/10 bg-foreground/10 p-3 shrink-0 overflow-y-auto">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setActiveCategory(cat)}
                class={`w-full text-left px-3 py-2 text-xs font-semibold rounded-lg mb-1 transition-colors ${
                  activeCategory === cat
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground hover:bg-background/5"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          {/* Main content */}
          <div class="flex-1 flex flex-col overflow-hidden">
            {/* Search + Create */}
            <div class="p-4 border-b border-border/5 flex gap-3 shrink-0">
              <input
                type="search"
                value={searchQuery}
                onInput={(e) =>
                  setSearchQuery((e.target as HTMLInputElement).value)}
                placeholder="Search templates…"
                class="flex-1 bg-foreground/5 border border-border/10 rounded-full px-5 py-2.5 text-sm text-foreground focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/20 transition-all shadow-inner"
              />
            </div>

            {/* Template Grid */}
            <div class="flex-1 overflow-y-auto p-4">
              {isLoading
                ? (
                  <div class="flex items-center justify-center h-40 text-muted-foreground text-sm">
                    Loading…
                  </div>
                )
                : filtered.length === 0
                ? (
                  <div class="flex flex-col items-center justify-center h-40 text-center gap-4">
                    <span class="text-4xl">📂</span>
                    <p class="text-sm text-muted-foreground">
                      No templates found. Create your first one below.
                    </p>
                    <div class="flex gap-2 items-center w-full max-w-sm">
                      <input
                        type="text"
                        value={newTemplateTitle}
                        onInput={(e) =>
                          setNewTemplateTitle(
                            (e.target as HTMLInputElement).value,
                          )}
                        placeholder="Template name…"
                        class="flex-1 bg-foreground/40 border border-border/10 rounded-xl px-4 py-2 text-sm text-foreground focus:outline-none focus:border-primary/50"
                      />
                      <button
                        type="button"
                        onClick={handleCreateTemplate}
                        disabled={isCreating || !newTemplateTitle.trim()}
                        class="px-4 py-2 text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl transition-all disabled:opacity-50"
                      >
                        Create
                      </button>
                    </div>
                  </div>
                )
                : (
                  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {filtered.map((t) => (
                      <div
                        key={t.template_id}
                        class="backdrop-blur-xl group relative p-6 rounded-[1.5rem] border border-border/10 bg-background/5 hover:bg-background/[0.08] hover:border-primary/40 transition-all flex flex-col gap-4 shadow-sm hover:shadow-lg"
                      >
                        <div class="flex items-start justify-between gap-2">
                          <div class="flex-1 min-w-0">
                            <h4 class="font-bold text-foreground text-sm truncate">
                              {t.title}
                            </h4>
                            <p class="text-[10px] text-muted-foreground mt-0.5">
                              {t.category}
                            </p>
                          </div>
                          <div class="flex flex-col items-end gap-1 shrink-0">
                            <span
                              class={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full border ${
                                VISIBILITY_BADGE[t.visibility]
                              }`}
                            >
                              {t.visibility}
                            </span>
                            {t.is_ai_generated && (
                              <span class="text-[8px] text-primary">🤖 AI</span>
                            )}
                          </div>
                        </div>

                        {t.description && (
                          <p class="text-xs text-muted-foreground line-clamp-2">
                            {t.description}
                          </p>
                        )}

                        <div class="flex items-center justify-between mt-auto pt-2 border-t border-border/5">
                          <div>
                            <p class="text-[9px] text-muted-foreground/50">
                              By {t.owner_name}
                            </p>
                            {t.fork_count > 0 && (
                              <p class="text-[9px] text-muted-foreground/50">
                                🍴 {t.fork_count} forks
                              </p>
                            )}
                          </div>
                          <div class="flex gap-2">
                            {t.is_mine && (
                              <button
                                type="button"
                                onClick={() =>
                                  setSelectedForDelete(t.template_id)}
                                class="text-[10px] text-muted-foreground hover:text-red-400 transition-colors"
                                title="Delete template"
                              >
                                🗑
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => handleUseTemplate(t)}
                              class="text-xs font-bold text-primary hover:text-primary/80 transition-colors"
                            >
                              Use →
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}

                    {/* Create new card */}
                    <div
                      class="p-6 rounded-[1.5rem] border-2 border-dashed border-border/10 hover:border-primary/40 bg-background/5 hover:bg-background/10 transition-all flex flex-col items-center justify-center gap-3 min-h-[140px] cursor-pointer group shadow-sm"
                      onClick={onCreateBlank}
                    >
                      <span class="text-3xl opacity-40 group-hover:opacity-70 transition-opacity">
                        +
                      </span>
                      <p class="text-xs text-muted-foreground group-hover:text-foreground transition-colors text-center">
                        Start from scratch
                      </p>
                    </div>
                  </div>
                )}
            </div>
          </div>
        </div>

        {/* Delete confirm */}
        {selectedForDelete && (
          <div class="absolute inset-0 bg-foreground/70 flex items-center justify-center rounded-2xl">
            <div class="bg-background border border-red-500/20 rounded-xl p-6 max-w-sm w-full mx-4 space-y-4">
              <h4 class="font-bold text-foreground">Delete Template?</h4>
              <p class="text-sm text-muted-foreground">
                This action is permanent and cannot be undone.
              </p>
              <div class="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedForDelete(null)}
                  class="px-4 py-2 text-sm text-muted-foreground bg-background/5 hover:bg-background/10 rounded-lg border border-border/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => handleDeleteTemplate(selectedForDelete)}
                  class="px-4 py-2 text-sm font-bold bg-red-600 hover:bg-red-700 text-white rounded-lg transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
