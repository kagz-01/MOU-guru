import { useCallback, useEffect, useRef, useState } from "preact/hooks";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────
interface ClauseFlag {
  flag_id: string;
  clause_ref: string;
  clause_snippet: string;
  reason: string;
  status: string;
  ai_suggestion: string | null;
  flagged_by_name: string;
  created_at: string;
}

interface Version {
  version_id: string;
  version_label: string;
  saved_by_name: string;
  created_at: string;
}

interface MOUEditorProps {
  mouId: string;
  initialHtml?: string;
  isLocked?: boolean;
  canEdit?: boolean;
}

// ─────────────────────────────────────────────────────────────────────────────
// Toolbar Command
// ─────────────────────────────────────────────────────────────────────────────
function execCmd(command: string, value?: string) {
  document.execCommand(command, false, value ?? "");
}

// ─────────────────────────────────────────────────────────────────────────────
// Component
// ─────────────────────────────────────────────────────────────────────────────
export default function MOUEditor(
  { mouId, initialHtml = "", isLocked = false, canEdit = true }: MOUEditorProps,
) {
  const editorRef = useRef<HTMLDivElement>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saved" | "error">(
    "idle",
  );
  const [flags, setFlags] = useState<ClauseFlag[]>([]);
  const [versions, setVersions] = useState<Version[]>([]);
  const [showVersions, setShowVersions] = useState(false);
  const [showAIPanel, setShowAIPanel] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [showFlagPanel, setShowFlagPanel] = useState(false);
  const [flagReason, setFlagReason] = useState("");
  const [selectedClauseText, setSelectedClauseText] = useState("");
  const [activeTab, setActiveTab] = useState<"editor" | "flags" | "export">(
    "editor",
  );
  const autoSaveTimer = useRef<number | null>(null);

  // ── Load content + flags + versions ──────────────────────────────────────
  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/mou/${mouId}/content`);
        if (res.ok) {
          const data = await res.json() as {
            mou: { content_html: string };
            flags: ClauseFlag[];
            versions: Version[];
          };
          if (editorRef.current) {
            editorRef.current.innerHTML = data.mou.content_html || initialHtml;
          }
          setFlags(data.flags || []);
          setVersions(data.versions || []);
        } else if (editorRef.current) {
          editorRef.current.innerHTML = initialHtml;
        }
      } catch {
        if (editorRef.current) editorRef.current.innerHTML = initialHtml;
      }
    }
    load();
  }, [mouId]);

  // ── Auto-save (debounced 3s after last keystroke) ─────────────────────────
  const scheduleAutoSave = useCallback(() => {
    if (!canEdit || isLocked) return;
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = setTimeout(() => {
      handleSave("auto");
    }, 3000) as unknown as number;
  }, [canEdit, isLocked]);

  // ── Save ─────────────────────────────────────────────────────────────────
  const handleSave = async (mode: "auto" | "manual" = "manual") => {
    if (!editorRef.current || isLocked) return;
    setIsSaving(true);
    try {
      const res = await fetch(`/api/mou/${mouId}/content`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content_html: editorRef.current.innerHTML,
          version_label: mode === "manual"
            ? `Manual save ${new Date().toLocaleTimeString("en-KE")}`
            : undefined,
        }),
      });
      if (res.ok) {
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2000);
      } else setSaveStatus("error");
    } catch {
      setSaveStatus("error");
    } finally {
      setIsSaving(false);
    }
  };

  // ── AI Generate ───────────────────────────────────────────────────────────
  const handleAIGenerate = async () => {
    if (!aiPrompt.trim() || !editorRef.current) return;
    setIsGenerating(true);
    try {
      const res = await fetch(`/api/mou/${mouId}/generate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      if (res.ok) {
        const data = await res.json() as {
          content_html: string;
          ai_generated: boolean;
        };
        editorRef.current.innerHTML = data.content_html;
        setShowAIPanel(false);
        setAiPrompt("");
        setSaveStatus("idle");
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  // ── Flag a clause ─────────────────────────────────────────────────────────
  const handleFlagClause = async () => {
    if (!flagReason.trim()) return;
    const selection = globalThis.getSelection();
    const clauseText = selection?.toString() || selectedClauseText;

    try {
      await fetch(`/api/mou/${mouId}/flags`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clause_ref: `selection-${Date.now()}`,
          clause_snippet: clauseText.substring(0, 200),
          reason: flagReason,
        }),
      });
      setShowFlagPanel(false);
      setFlagReason("");
      // Refresh flags
      const res = await fetch(`/api/mou/${mouId}/content`);
      if (res.ok) {
        const data = await res.json() as { flags: ClauseFlag[] };
        setFlags(data.flags || []);
      }
    } catch (err) {
      console.error(err);
    }
  };

  // ── Capture selection for flagging ────────────────────────────────────────
  const handleMouseUp = () => {
    const sel = globalThis.getSelection()?.toString().trim();
    if (sel) setSelectedClauseText(sel);
  };

  // ── Export as HTML (download) ─────────────────────────────────────────────
  const handleExportHTML = () => {
    const html = editorRef.current?.innerHTML || "";
    const blob = new Blob(
      [`<!DOCTYPE html><html><body>${html}</body></html>`],
      { type: "text/html" },
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `mou_${mouId}_draft.html`;
    a.click();
  };

  const readOnly = isLocked || !canEdit;

  return (
    <div class="flex flex-col h-full bg-background text-foreground">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div class="flex items-center justify-between px-4 py-3 border-b border-border/10 bg-foreground/20 shrink-0 gap-3 flex-wrap">
        <div class="flex items-center gap-2">
          {/* Tab switcher */}
          {(["editor", "flags", "export"] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              class={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-lg transition-all ${
                    activeTab === tab
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground bg-background/5"
              }`}
            >
              {tab === "editor"
                ? "✍️ Editor"
                : tab === "flags"
                ? `⚑ Flags (${flags.length})`
                : "📤 Export"}
            </button>
          ))}
        </div>

        <div class="flex items-center gap-2">
          {/* Save status */}
          <span
            class={`text-xs font-mono transition-all ${
              saveStatus === "saved"
                ? "text-emerald-400"
                : saveStatus === "error"
                ? "text-red-400"
                : "text-muted-foreground/40"
            }`}
          >
            {saveStatus === "saved"
              ? "✓ Saved"
              : saveStatus === "error"
              ? "✗ Error"
              : isSaving
              ? "Saving…"
              : ""}
          </span>

          {!readOnly && (
            <>
              <button
                type="button"
                onClick={() => setShowAIPanel(true)}
                class="flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold bg-gradient-to-r from-sky-500/20 to-primary/20 text-primary border border-primary/30 rounded-lg hover:border-primary/60 transition-all"
              >
                🤖 M-Guru AI
              </button>
              <button
                type="button"
                onClick={() => setShowVersions(!showVersions)}
                class="px-3 py-1.5 text-xs font-bold text-muted-foreground bg-background/5 rounded-lg hover:bg-background/10 transition-all"
              >
                🕒 History
              </button>
              <button
                type="button"
                onClick={() => handleSave("manual")}
                disabled={isSaving}
                class="px-4 py-1.5 text-xs font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-all disabled:opacity-50 shadow shadow-primary/20"
              >
                {isSaving ? "Saving…" : "💾 Save"}
              </button>
            </>
          )}

          {readOnly && (
            <span class="text-[10px] font-black uppercase tracking-widest text-amber-400 bg-amber-400/10 border border-amber-400/30 px-3 py-1.5 rounded-full">
              🔒 Read-only
            </span>
          )}
        </div>
      </div>

      <div class="flex flex-1 overflow-hidden">
        {/* ── Main content area ──────────────────────────────────────────── */}
        <div class="flex-1 flex flex-col overflow-hidden">
          {/* EDITOR TAB */}
          {activeTab === "editor" && (
            <>
              {/* Formatting Toolbar */}
              {!readOnly && (
                <div class="flex items-center gap-1 px-4 py-2 border-b border-border/5 bg-foreground/10 flex-wrap shrink-0">
                  {[
                    {
                      label: "B",
                      cmd: "bold",
                      title: "Bold",
                      style: "font-bold",
                    },
                    {
                      label: "I",
                      cmd: "italic",
                      title: "Italic",
                      style: "italic",
                    },
                    {
                      label: "U",
                      cmd: "underline",
                      title: "Underline",
                      style: "underline",
                    },
                  ].map(({ label, cmd, title, style }) => (
                    <button
                      key={cmd}
                      type="button"
                      title={title}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        execCmd(cmd);
                      }}
                      class={`w-7 h-7 ${style} text-xs text-foreground/80 hover:text-foreground hover:bg-background/10 rounded transition-colors`}
                    >
                      {label}
                    </button>
                  ))}

                  <div class="w-px h-5 bg-border/10 mx-1" />

                  {[1, 2, 3].map((n) => (
                    <button
                      key={n}
                      type="button"
                      title={`Heading ${n}`}
                      onMouseDown={(e) => {
                        e.preventDefault();
                        execCmd("formatBlock", `h${n}`);
                      }}
                      class="px-2 h-7 text-xs text-foreground/80 hover:text-foreground hover:bg-background/10 rounded transition-colors font-bold"
                    >
                      H{n}
                    </button>
                  ))}

                  <div class="w-px h-5 bg-border/10 mx-1" />

                  <button
                    type="button"
                    title="Unordered list"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      execCmd("insertUnorderedList");
                    }}
                    class="px-2 h-7 text-xs text-foreground/80 hover:text-foreground hover:bg-background/10 rounded transition-colors"
                  >
                    • List
                  </button>
                  <button
                    type="button"
                    title="Ordered list"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      execCmd("insertOrderedList");
                    }}
                    class="px-2 h-7 text-xs text-foreground/80 hover:text-foreground hover:bg-background/10 rounded transition-colors"
                  >
                    1. List
                  </button>

                  <div class="w-px h-5 bg-border/10 mx-1" />

                  <button
                    type="button"
                    title="Flag selected clause"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setShowFlagPanel(true);
                    }}
                    class="px-2 h-7 text-xs text-amber-400/80 hover:text-amber-400 hover:bg-amber-400/10 rounded transition-colors"
                  >
                    ⚑ Flag Clause
                  </button>
                </div>
              )}

              {/* The editor */}
              <div
                ref={editorRef}
                contentEditable={!readOnly}
                onInput={scheduleAutoSave}
                onMouseUp={handleMouseUp}
                class={`flex-1 overflow-y-auto p-8 md:p-12 max-w-4xl w-full mx-auto outline-none focus:ring-0 leading-relaxed mou-editor-body ${
                  readOnly ? "opacity-80 select-text" : ""
                }`}
                style={{
                  minHeight: "600px",
                  fontSize: "14px",
                  lineHeight: "1.8",
                }}
              />
            </>
          )}

          {/* FLAGS TAB */}
          {activeTab === "flags" && (
            <div class="flex-1 overflow-y-auto p-6 space-y-4">
              <div class="flex items-center justify-between mb-4">
                <h3 class="font-serif font-bold text-foreground">
                  Open Clause Flags
                </h3>
                {!readOnly && (
                  <button
                    type="button"
                    onClick={() => setShowFlagPanel(true)}
                    class="text-xs px-3 py-1.5 bg-amber-500/10 border border-amber-500/30 text-amber-400 rounded-lg hover:bg-amber-500/20 transition-all"
                  >
                    + Flag a Clause
                  </button>
                )}
              </div>
              {flags.length === 0
                ? (
                  <div class="text-center py-16 text-muted-foreground text-sm italic">
                    No open flags. All parties are in agreement on the current
                    draft.
                  </div>
                )
                : (
                  flags.map((flag) => (
                    <div
                      key={flag.flag_id}
                      class="p-5 rounded-xl border border-amber-500/20 bg-amber-500/5 space-y-3"
                    >
                      <div class="flex items-start justify-between gap-3">
                        <div>
                          <span class="text-[9px] font-black uppercase tracking-widest text-amber-400">
                            ⚑ Flagged Clause
                          </span>
                          <p class="text-sm font-semibold text-foreground mt-1">
                            "{flag.clause_snippet}"
                          </p>
                        </div>
                      </div>
                      <p class="text-sm text-muted-foreground">
                        <strong class="text-foreground">Reason:</strong>{" "}
                        {flag.reason}
                      </p>
                      {flag.ai_suggestion && (
                        <div class="p-3 bg-primary/10 border border-primary/20 rounded-lg">
                          <p class="text-[10px] font-black uppercase tracking-widest text-primary mb-1">
                            🤖 M-Guru Suggestion
                          </p>
                          <p class="text-sm text-foreground/80">
                            {flag.ai_suggestion}
                          </p>
                        </div>
                      )}
                      <p class="text-[10px] text-muted-foreground/50 font-mono">
                        By {flag.flagged_by_name} ·{" "}
                        {new Date(flag.created_at).toLocaleString("en-KE")}
                      </p>
                    </div>
                  ))
                )}
            </div>
          )}

          {/* EXPORT TAB */}
          {activeTab === "export" && (
            <div class="flex-1 overflow-y-auto p-6 space-y-4">
              <p class="text-sm text-muted-foreground">
                Download the current draft for external review or editing.
              </p>
              <div class="grid gap-3">
                <button
                  type="button"
                  onClick={handleExportHTML}
                  class="flex items-center gap-4 p-5 rounded-xl border border-border/10 bg-background/5 hover:bg-background/10 transition-all group text-left"
                >
                  <div class="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-red-500 flex items-center justify-center text-2xl shrink-0">
                    📄
                  </div>
                  <div>
                    <h4 class="font-bold text-foreground group-hover:text-primary transition-colors">
                      Download as HTML
                    </h4>
                    <p class="text-xs text-muted-foreground mt-0.5">
                      Opens in any browser. Can be printed as PDF from there.
                    </p>
                  </div>
                </button>
                <div class="flex items-start gap-3 p-4 rounded-xl border border-primary/20 bg-primary/5">
                  <span class="text-primary text-lg mt-0.5">💡</span>
                  <p class="text-xs text-primary/80">
                    <strong>For Word/LibreOffice:</strong>{" "}
                    Download the HTML file, then open it in Word (File → Open).
                    Word will import it automatically. Save it as .docx, make
                    your changes, then paste your edits back into the MOU-Guru
                    editor.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Version History Sidebar ──────────────────────────────────── */}
        {showVersions && (
          <div class="w-72 border-l border-border/10 bg-foreground/20 flex flex-col shrink-0">
            <div class="p-4 border-b border-border/10 flex justify-between items-center">
              <h4 class="text-sm font-bold text-foreground">Version History</h4>
              <button
                type="button"
                onClick={() => setShowVersions(false)}
                class="text-muted-foreground hover:text-foreground"
              >
                ✕
              </button>
            </div>
            <div class="flex-1 overflow-y-auto divide-y divide-border/5">
              {versions.length === 0
                ? (
                  <p class="p-4 text-xs text-muted-foreground italic">
                    No versions saved yet.
                  </p>
                )
                : (
                  versions.map((v) => (
                    <div
                      key={v.version_id}
                      class="p-4 hover:bg-background/5 transition-colors cursor-pointer"
                    >
                      <p class="text-sm font-semibold text-foreground truncate">
                        {v.version_label}
                      </p>
                      <p class="text-xs text-muted-foreground mt-1">
                        By {v.saved_by_name}
                      </p>
                      <p class="text-[10px] text-muted-foreground/50 font-mono mt-1">
                        {new Date(v.created_at).toLocaleString("en-KE")}
                      </p>
                    </div>
                  ))
                )}
            </div>
          </div>
        )}
      </div>

      {/* ── AI Generation Panel ─────────────────────────────────────────── */}
      {showAIPanel && (
        <div class="fixed inset-0 bg-foreground/70 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div class="bg-background border border-primary/20 rounded-2xl shadow-[0_0_60px_rgba(var(--primary-rgb),0.15)] w-full max-w-lg overflow-hidden">
            <div class="p-6 border-b border-border/10 bg-gradient-to-r from-primary/10 to-sky-500/10">
              <h3 class="text-xl font-serif font-bold text-foreground flex items-center gap-2">
                🤖 M-Guru AI Generator
              </h3>
              <p class="text-xs text-muted-foreground mt-1">
                Describe your MOU and I'll draft it for you.
              </p>
            </div>
            <div class="p-6 space-y-4">
              <textarea
                value={aiPrompt}
                onInput={(e) =>
                  setAiPrompt((e.target as HTMLTextAreaElement).value)}
                placeholder='e.g. "An MOU between a Nairobi-based tech startup and a logistics company for a 12-month software integration project. Monthly fees of KES 80,000. IP stays with the startup."'
                rows={5}
                class="w-full bg-foreground/40 border border-border/10 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-primary/50 transition-colors resize-none"
                disabled={isGenerating}
              />
              <div class="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAIPanel(false)}
                  disabled={isGenerating}
                  class="px-4 py-2 text-sm text-muted-foreground bg-background/5 hover:bg-background/10 rounded-lg transition-colors border border-border/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleAIGenerate}
                  disabled={isGenerating || !aiPrompt.trim()}
                  class="px-6 py-2 text-sm font-bold bg-primary hover:bg-primary/90 text-primary-foreground rounded-lg transition-all shadow-lg shadow-primary/20 disabled:opacity-50"
                >
                  {isGenerating ? "✨ Generating…" : "✨ Generate MOU"}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Flag Clause Panel ────────────────────────────────────────────── */}
      {showFlagPanel && (
        <div class="fixed inset-0 bg-foreground/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div class="bg-background border border-amber-500/20 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div class="p-5 border-b border-amber-500/20 bg-amber-500/5">
              <h3 class="text-lg font-bold text-amber-400">⚑ Flag a Clause</h3>
              <p class="text-xs text-muted-foreground mt-1">
                {selectedClauseText
                  ? `"${selectedClauseText.substring(0, 60)}…"`
                  : "Highlight text in the editor first, then flag it."}
              </p>
            </div>
            <div class="p-5 space-y-4">
              <textarea
                value={flagReason}
                onInput={(e) =>
                  setFlagReason((e.target as HTMLTextAreaElement).value)}
                placeholder="Explain your objection or concern about this clause..."
                rows={3}
                class="w-full bg-foreground/40 border border-border/10 rounded-xl px-4 py-3 text-sm text-foreground focus:outline-none focus:border-amber-500/50 transition-colors resize-none"
              />
              <div class="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowFlagPanel(false)}
                  class="px-4 py-2 text-sm text-muted-foreground bg-background/5 hover:bg-background/10 rounded-lg transition-colors border border-border/10"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleFlagClause}
                  disabled={!flagReason.trim()}
                  class="px-4 py-2 text-sm font-bold bg-amber-500 hover:bg-amber-500/90 text-background rounded-lg transition-all disabled:opacity-50"
                >
                  Submit Flag
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
