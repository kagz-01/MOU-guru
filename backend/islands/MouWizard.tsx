import { useRef, useState } from "preact/hooks";
import { emptyTemplateData, MouFormData } from "../utils/templates.ts";

type FlaggedRisk = {
  field: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  message: string;
  option: string;
};

interface MouWizardProps {
  initialData?: MouFormData;
}

export default function MouWizard({ initialData }: MouWizardProps) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<MouFormData>(
    initialData || emptyTemplateData,
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [_createdMouId, setCreatedMouId] = useState<string | null>(null);

  // AI Analyzer State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [riskScore, setRiskScore] = useState<number | null>(null);
  const [flaggedRisks, setFlaggedRisks] = useState<FlaggedRisk[]>([]);
  const [suggestions, setSuggestions] = useState<Record<string, string>>({});
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractionSummary, setExtractionSummary] = useState<string | null>(
    null,
  );
  const [extractionIsLikely, setExtractionIsLikely] = useState<boolean | null>(
    null,
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const totalSteps = 3;

  const handleChange = (e: Event) => {
    const target = e.target as
      | HTMLInputElement
      | HTMLTextAreaElement
      | HTMLSelectElement;
    const name = target.name;
    const value = target.type === "checkbox"
      ? (target as HTMLInputElement).checked
      : target.value;

    setData((prev) => ({ ...prev, [name]: value }));
  };

  const handleBindingToggle = (field: string) => {
    setData((prev) => ({
      ...prev,
      binding_metadata: {
        ...prev.binding_metadata,
        [field]: !prev.binding_metadata[field],
      },
    }));
  };

  const nextStep = () => {
    if (step === 1) {
      if (
        !data.reference_no || !data.title || !data.start_date ||
        !data.end_date ||
        !data.agreement_type || !data.business_objective ||
        !data.party_names || data.party_names.length < 2 ||
        data.party_names.slice(0, 2).some((p) => !p || !String(p).trim())
      ) {
        setError("Please fill out all required fields in this step.");
        return;
      }
      if (new Date(data.end_date) <= new Date(data.start_date)) {
        setError("End Date must be after Start Date.");
        return;
      }
    }
    setError(null);
    setStep((prev) => Math.min(prev + 1, totalSteps));
  };

  const prevStep = () => {
    setError(null);
    setStep((prev) => Math.max(prev - 1, 1));
  };

  const handleAiAudit = async () => {
    setIsAnalyzing(true);
    setError(null);
    try {
      const response = await fetch("/api/mou/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) throw new Error("AI analysis failed.");

      const result = await response.json();
      setRiskScore(result.riskScore);
      setFlaggedRisks(result.flaggedRisks || []);
      setSuggestions(result.suggestions || {});
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to run AI Audit");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const applySuggestion = (field: keyof MouFormData) => {
    if (suggestions[field as string]) {
      setData((prev) => ({
        ...prev,
        [field]: prev[field]
          ? `${prev[field]}\n\n${suggestions[field as string]}`
          : suggestions[field as string],
      }));
      setSuggestions((prev) => {
        const next = { ...prev };
        delete next[field as string];
        return next;
      });
    }
  };

  const handleFileUpload = async (e: Event) => {
    const target = e.target as HTMLInputElement;
    if (!target.files || target.files.length === 0) return;

    const file = target.files[0];
    const formData = new FormData();
    formData.append("file", file);

    setIsExtracting(true);
    setError(null);
    setExtractionSummary(null);

    try {
      const response = await fetch("/api/mou/extract", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to extract data from document.");
      }

      const result = await response.json();
      setExtractionIsLikely(Boolean(result?.isLikelyMou));
      const structuredSummaryParts = [
        result.reviewMessage || "Document reviewed.",
        result.parser ? `Parser: ${result.parser}` : null,
        result.party_names?.length
          ? `Parties: ${result.party_names.join(", ")}`
          : null,
        result.effective_date
          ? `Effective date: ${result.effective_date}`
          : null,
        result.obligation_hints?.length
          ? `Obligations: ${result.obligation_hints.join("; ")}`
          : null,
        `Confidence: ${(result.confidence * 100).toFixed(0)}%`,
      ].filter(Boolean);

      setData((prev) => ({
        ...prev,
        reference_no: result.reference_no || prev.reference_no,
        title: result.title || prev.title,
        description: result.description || prev.description,
        start_date: result.start_date || prev.start_date,
        end_date: result.end_date || prev.end_date,
        governing_law: result.governing_law || prev.governing_law,
        termination_clause: result.termination_clause ||
          prev.termination_clause,
        ip_terms: result.ip_terms || prev.ip_terms,
        renewal_terms: result.renewal_terms || prev.renewal_terms,
        binding_metadata: {
          ...prev.binding_metadata,
          ...(result.binding_metadata || {}),
        },
      }));

      setExtractionSummary(structuredSummaryParts.join(" • "));

      // If the server flagged the document as not likely an MOU or extraction failed,
      // expose a helpful suggestion to the user to OCR the file or upload a text-based PDF.
      if (result && result.isLikelyMou === false) {
        setExtractionSummary(result.reviewMessage || extractionSummary);
      }

      if (!result.isLikelyMou) {
        setError(
          result.reviewMessage ||
            "Please verify this document is an MOU before continuing.",
        );
      } else if (result.confidence < 0.6) {
        setError(
          "The extracted structure looks weak. Please review the draft carefully before continuing.",
        );
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to extract document",
      );
    } finally {
      setIsExtracting(false);
      target.value = "";
    }
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    if (step !== totalSteps) return;

    setIsSubmitting(true);
    setError(null);

    const payload = {
      ...data,
      confidentiality_level: data.confidentiality_level ||
        (data.confidentiality ? "confidential" : "internal"),
      binding_metadata: data.binding_metadata || {},
    };

    try {
      const response = await fetch("/api/mou/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Failed to create MOU");
      }

      const result = await response.json();
      setCreatedMouId(result.mou_id);
      setIsSubmitted(true);
      // Brief success flash then redirect
      setTimeout(() => {
        globalThis.location.href = `/mou/${result.mou_id}`;
      }, 1500);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create protocol",
      );
      setIsSubmitting(false);
    }
  };

  return (
    <div class="relative">
      {/* Success Toast Overlay */}
      {isSubmitted && (
        <div class="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-md animate-fade-in">
          <div class="backdrop-blur-xl p-10 rounded-[2.5rem] border border-emerald-500/30 shadow-2xl shadow-emerald-500/10 text-center max-w-sm space-y-4">
            <div class="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto">
              <svg
                class="w-8 h-8 text-emerald-400"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2.5"
                  d="M5 13l4 4L19 7"
                />
              </svg>
            </div>
            <h3 class="text-2xl font-serif font-black text-foreground">
              Agreement Compiled
            </h3>
            <p class="text-sm text-muted-foreground">
              Your protocol has been anchored. Redirecting to your agreement...
            </p>
            <div class="w-full bg-border/20 rounded-full h-1 overflow-hidden">
              <div
                class="h-full bg-emerald-500 rounded-full animate-pulse"
                style="width: 100%"
              />
            </div>
          </div>
        </div>
      )}

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start relative z-10 text-foreground">
        {/* Wizard Form Container (2/3 width on desktop) */}
        <div class="lg:col-span-2 backdrop-blur-xl rounded-[2rem] border border-border/40 overflow-hidden flex flex-col shadow-2xl transition-all">
          {/* Progress Header */}
          <div class="bg-foreground/20 px-8 py-8 border-b border-border/40 relative">
            <div
              class="absolute bottom-0 left-0 h-1 bg-primary transition-all duration-500 rounded-r-full"
              style={{ width: `${(step / totalSteps) * 100}%` }}
            >
            </div>
            <div class="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
              <div>
                <h2 class="text-3xl font-black font-serif tracking-tight mb-1 text-foreground">
                  Initialize Agreement
                </h2>
                <p class="text-xs font-bold uppercase tracking-widest text-primary">
                  Phase {step} // {totalSteps}: {step === 1
                    ? "Base Parameters"
                    : step === 2
                    ? "Legal Boundaries"
                    : "Lifecycle Directives"}
                </p>
              </div>
              <div class="flex items-center gap-2 font-mono text-sm text-muted-foreground/70">
                <span
                  class={`w-2 h-2 rounded-full ${
                    step >= 1
                      ? "bg-primary shadow-[0_0_8px_var(--primary)]"
                      : "bg-background/10"
                  }`}
                >
                </span>
                <span
                  class={`w-2 h-2 rounded-full ${
                    step >= 2
                      ? "bg-primary shadow-[0_0_8px_var(--primary)]"
                      : "bg-background/10"
                  }`}
                >
                </span>
                <span
                  class={`w-2 h-2 rounded-full ${
                    step >= 3
                      ? "bg-primary shadow-[0_0_8px_var(--primary)]"
                      : "bg-background/10"
                  }`}
                >
                </span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} class="p-8">
            {error && (
              <div class="mb-8 p-4 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-start gap-4 animate-fade-in shadow-lg shadow-rose-500/5">
                <div class="w-8 h-8 rounded-full bg-rose-500/20 flex items-center justify-center text-rose-400 font-bold shrink-0">
                  !
                </div>
                <p class="text-sm font-medium text-rose-400 pt-1">{error}</p>
              </div>
            )}

            {/* Form Steps */}
            <div class="min-h-[400px]">
              {/* Step 1: Core Details */}
              {step === 1 && (
                <div class="space-y-8 animate-fade-in">
                  {/* AI Document Upload */}
                  <div class="relative overflow-hidden rounded-xl border border-primary/20 bg-primary/5 hover:bg-primary/10 transition-colors p-6 group cursor-pointer">
                    <div class="absolute inset-0 bg-gradient-to-r from-primary/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity">
                    </div>
                    <div class="flex items-center gap-5 relative z-10">
                      <div class="w-12 h-12 rounded-xl bg-primary/20 flex items-center justify-center shadow-inner shadow-primary/20">
                        <svg
                          class="w-6 h-6 text-primary"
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
                      </div>
                      <div>
                        <h4 class="font-bold text-foreground">
                          AI Auto-Extraction Engine
                        </h4>
                        <p class="text-xs text-muted-foreground mt-1">
                          Upload any document format to auto-populate
                          parameters, including PDF, Word, ODT, RTF, and more.
                        </p>
                      </div>
                    </div>
                    <input
                      type="file"
                      accept="*/*"
                      ref={(el) => {
                        fileInputRef.current = el;
                      }}
                      onChange={handleFileUpload}
                      disabled={isExtracting}
                      class="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-wait z-20"
                    />
                    {isExtracting && (
                      <div class="absolute inset-0 bg-background/80 backdrop-blur-sm flex items-center justify-center z-30">
                        <div class="flex items-center gap-3 text-primary font-bold uppercase tracking-widest text-xs">
                          <svg
                            class="w-4 h-4 animate-spin"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                          >
                            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                          </svg>
                          Parsing Obligations...
                        </div>
                      </div>
                    )}
                  </div>

                  {extractionSummary && (
                    <div class="rounded-xl border border-primary/20 bg-primary/10 p-4 text-sm text-foreground">
                      <p class="font-semibold text-primary">
                        Extraction review
                      </p>
                      <p class="mt-2 text-sm text-muted-foreground">
                        {extractionSummary}
                      </p>

                      {extractionIsLikely === false && (
                        <div class="mt-3 p-3 bg-background/5 rounded-md border border-border/10">
                          <p class="text-sm text-foreground">
                            If your file is a scanned PDF or image, the
                            extractor may not read text. Try OCR and upload a
                            text-based PDF, or download and re-upload a
                            searchable PDF.
                          </p>
                          <div class="mt-2 flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              class="px-3 py-1 rounded-full bg-background/10 hover:bg-background/20"
                            >
                              Upload OCR'd PDF
                            </button>
                            <a
                              class="text-sm text-primary underline"
                              href="https://github.com/your-org/ocr-help"
                              target="_blank"
                            >
                              How to OCR a PDF
                            </a>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="space-y-2 group">
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
                        Agreement Reference *
                      </label>
                      <input
                        type="text"
                        name="reference_no"
                        value={data.reference_no}
                        onChange={handleChange}
                        placeholder="e.g. MOU-2026-001"
                        class="w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-mono text-sm shadow-inner"
                      />
                    </div>
                    <div class="space-y-2 group">
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
                        Strategic Designation *
                      </label>
                      <input
                        type="text"
                        name="title"
                        value={data.title}
                        onChange={handleChange}
                        placeholder="Partnership with..."
                        class="w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-serif text-base shadow-inner"
                      />
                    </div>
                  </div>
                  <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
                    <div class="space-y-2 group">
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
                        Agreement Type *
                      </label>
                      <select
                        name="agreement_type"
                        value={data.agreement_type}
                        onChange={handleChange}
                        class="w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-serif text-base shadow-inner"
                      >
                        <option value="">Select agreement type</option>
                        <option value="NDA">NDA</option>
                        <option value="Service Agreement">
                          Service Agreement
                        </option>
                        <option value="Joint Venture">Joint Venture</option>
                        <option value="Supply Agreement">
                          Supply Agreement
                        </option>
                        <option value="Partnership Agreement">
                          Partnership Agreement
                        </option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div class="space-y-2 group">
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
                        Business Objective *
                      </label>
                      <input
                        type="text"
                        name="business_objective"
                        value={data.business_objective}
                        onChange={handleChange}
                        placeholder="e.g. Formalize renewable energy collaboration"
                        class="w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-serif text-base shadow-inner"
                      />
                    </div>
                  </div>
                  <div class="mt-6">
                    <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4 mb-3">
                      Parties *
                    </label>

                    <div class="space-y-3">
                      {(data.party_names || ["", ""]).map((p, idx) => (
                        <div class="flex items-center gap-3" key={idx}>
                          <input
                            type="text"
                            value={p || ""}
                            onChange={(e) => {
                              const current = data.party_names || ["", ""];
                              const next = [...current];
                              next[idx] = (e.target as HTMLInputElement).value;
                              setData((prev) => ({
                                ...prev,
                                party_names: next,
                              }));
                            }}
                            placeholder={`Party ${idx + 1} name`}
                            class="flex-1 px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-serif text-base shadow-inner"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const current = data.party_names || [];
                              if (current.length <= 1) {
                                // keep at least one entry
                                setData((prev) => ({
                                  ...prev,
                                  party_names: [""],
                                }));
                                return;
                              }
                              const next = [...current];
                              next.splice(idx, 1);
                              setData((prev) => ({
                                ...prev,
                                party_names: next,
                              }));
                            }}
                            class="px-4 py-2 text-sm rounded-full border hover:bg-rose-500/5"
                          >
                            Remove
                          </button>
                        </div>
                      ))}

                      <div>
                        <button
                          type="button"
                          onClick={() => {
                            const current = data.party_names || [];
                            setData((prev) => ({
                              ...prev,
                              party_names: [...current, ""],
                            }));
                          }}
                          class="mt-2 px-4 py-2 rounded-full bg-background/10 hover:bg-background/20"
                        >
                          + Add another party
                        </button>
                      </div>
                    </div>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="space-y-2 group">
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
                        Initiation Vector *
                      </label>
                      <input
                        type="date"
                        name="start_date"
                        value={data.start_date}
                        onChange={handleChange}
                        class="w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-mono text-sm shadow-inner [color-scheme:dark]"
                      />
                    </div>
                    <div class="space-y-2 group">
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
                        Termination Vector *
                      </label>
                      <input
                        type="date"
                        name="end_date"
                        value={data.end_date}
                        onChange={handleChange}
                        class="w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-mono text-sm shadow-inner [color-scheme:dark]"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Step 2: Legal Terms */}
              {step === 2 && (
                <div class="space-y-8 animate-fade-in">
                  <div class="space-y-2">
                    <div class="flex justify-between items-center mb-1">
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        Strategic Overview & Intent
                      </label>
                      <button
                        type="button"
                        onClick={() => handleBindingToggle("description")}
                        class={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${
                          data.binding_metadata.description
                            ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                            : "bg-foreground/5 text-muted-foreground border-border/10 hover:border-border/20"
                        }`}
                      >
                        {data.binding_metadata.description
                          ? "🔒 IMMUTABLE (BINDING)"
                          : "📄 ADVISORY (NON-BINDING)"}
                      </button>
                    </div>
                    <textarea
                      name="description"
                      value={data.description}
                      onChange={handleChange}
                      rows={5}
                      placeholder="Explicitly define the scope of the partnership..."
                      class={`w-full px-6 py-4 bg-background/40 border rounded-[1.5rem] focus:outline-none transition-all font-serif text-base resize-none shadow-inner ${
                        data.binding_metadata.description
                          ? "border-rose-500/30 focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/50"
                          : "border-border/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                      }`}
                    >
                    </textarea>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="space-y-2">
                      <div class="flex justify-between items-center mb-1">
                        <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                          Governing Law
                        </label>
                        <button
                          type="button"
                          onClick={() => handleBindingToggle("governing_law")}
                          class={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${
                            data.binding_metadata.governing_law
                              ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                              : "bg-background/5 text-muted-foreground border-border/10 hover:border-border/20"
                          }`}
                        >
                          {data.binding_metadata.governing_law
                            ? "🔒 BINDING"
                            : "📄 NON-BINDING"}
                        </button>
                      </div>
                      <input
                        type="text"
                        name="governing_law"
                        value={data.governing_law}
                        onChange={handleChange}
                        placeholder="e.g. State of Delaware"
                        class={`w-full px-6 py-4 bg-background/40 border rounded-full focus:outline-none transition-all font-serif text-base shadow-inner ${
                          data.binding_metadata.governing_law
                            ? "border-rose-500/30 focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/50"
                            : "border-border/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                        }`}
                      />
                    </div>

                    <div class="flex items-end pb-1">
                      <label class="relative flex items-center px-6 py-5 border border-border/10 bg-background/40 rounded-[1.5rem] w-full hover:border-primary/30 cursor-pointer transition-all group shadow-inner">
                        <input
                          type="checkbox"
                          name="confidentiality"
                          checked={data.confidentiality}
                          onChange={handleChange}
                          class="w-5 h-5 rounded border-border/20 bg-background/60 text-primary focus:ring-primary focus:ring-offset-background cursor-pointer"
                        />
                        <span class="ml-4 block text-[10px] font-bold uppercase tracking-widest flex-1 cursor-pointer group-hover:text-primary transition-colors">
                          Enforce Strict Confidentiality
                        </span>
                      </label>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 3: Lifecycle Rules */}
              {step === 3 && (
                <div class="space-y-8 animate-fade-in">
                  <div class="space-y-2">
                    <div class="flex justify-between items-center mb-1">
                      <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        IP Directives
                      </label>
                      <button
                        type="button"
                        onClick={() => handleBindingToggle("ip_terms")}
                        class={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${
                          data.binding_metadata.ip_terms
                            ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                            : "bg-foreground/5 text-muted-foreground border-border/10 hover:border-border/20"
                        }`}
                      >
                        {data.binding_metadata.ip_terms
                          ? "🔒 BINDING"
                          : "📄 NON-BINDING"}
                      </button>
                    </div>
                    <textarea
                      name="ip_terms"
                      value={data.ip_terms}
                      onChange={handleChange}
                      rows={4}
                      placeholder="Specify ownership of co-developed IP..."
                      class={`w-full px-6 py-4 bg-background/40 border rounded-[1.5rem] focus:outline-none transition-all font-serif text-base resize-none shadow-inner ${
                        data.binding_metadata.ip_terms
                          ? "border-rose-500/30 focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/50"
                          : "border-border/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                      }`}
                    >
                    </textarea>
                  </div>

                  <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div class="space-y-2">
                      <div class="flex justify-between items-center mb-1">
                        <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                          Renewal Matrix
                        </label>
                        <button
                          type="button"
                          onClick={() => handleBindingToggle("renewal_terms")}
                          class={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${
                            data.binding_metadata.renewal_terms
                              ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                              : "bg-background/5 text-muted-foreground border-border/10 hover:border-border/20"
                          }`}
                        >
                          {data.binding_metadata.renewal_terms
                            ? "🔒 BINDING"
                            : "📄 NON-BINDING"}
                        </button>
                      </div>
                      <input
                        type="text"
                        name="renewal_terms"
                        value={data.renewal_terms}
                        onChange={handleChange}
                        placeholder="e.g. Annual Auto-Renewal"
                        class={`w-full px-6 py-4 bg-background/40 border rounded-full focus:outline-none transition-all font-serif text-base shadow-inner ${
                          data.binding_metadata.renewal_terms
                            ? "border-rose-500/30 focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/50"
                            : "border-border/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                        }`}
                      />
                    </div>

                    <div class="space-y-2">
                      <div class="flex justify-between items-center mb-1">
                        <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                          Termination Clause
                        </label>
                        <button
                          type="button"
                          onClick={() =>
                            handleBindingToggle("termination_clause")}
                          class={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${
                            data.binding_metadata.termination_clause
                              ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                              : "bg-background/5 text-muted-foreground border-border/10 hover:border-border/20"
                          }`}
                        >
                          {data.binding_metadata.termination_clause
                            ? "🔒 BINDING"
                            : "📄 NON-BINDING"}
                        </button>
                      </div>
                      <input
                        type="text"
                        name="termination_clause"
                        value={data.termination_clause}
                        onChange={handleChange}
                        placeholder="e.g. 30 Days Zero-Fault"
                        class={`w-full px-6 py-4 bg-background/40 border rounded-full focus:outline-none transition-all font-serif text-base shadow-inner ${
                          data.binding_metadata.termination_clause
                            ? "border-rose-500/30 focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/50"
                            : "border-border/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                        }`}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Navigation Controls */}
            <div class="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center mt-10 pt-6 border-t border-border/40 gap-4">
              <button
                type="button"
                onClick={prevStep}
                disabled={step === 1 || isSubmitting}
                class={`text-sm font-bold text-muted-foreground hover:text-foreground px-6 py-2.5 rounded-full transition-colors ${
                  step === 1 ? "opacity-0 pointer-events-none" : ""
                }`}
              >
                ← Retreat
              </button>

              {step < totalSteps
                ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    class="bg-background/10 hover:bg-background/20 text-foreground font-bold py-2.5 px-8 rounded-full transition-colors"
                  >
                    Proceed Phase {step + 1} →
                  </button>
                )
                : (
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    class="bg-primary hover:bg-primary/90 text-primary-foreground font-bold py-2.5 px-8 rounded-full transition-colors flex items-center justify-center gap-2 shadow-lg shadow-primary/20 disabled:opacity-50"
                  >
                    {isSubmitting
                      ? (
                        <>
                          <svg
                            class="w-4 h-4 animate-spin"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            stroke-width="2"
                          >
                            <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                          </svg>
                          Executing...
                        </>
                      )
                      : (
                        "Compile & Anchor Agreement"
                      )}
                  </button>
                )}
            </div>
          </form>
        </div>

        {/* AI Playbook Audit Sidebar (1/3 width on desktop) */}
        <div class="lg:col-span-1 backdrop-blur-xl rounded-[2rem] border border-border/40 p-6 shadow-2xl space-y-6">
          <div class="border-b border-border/40 pb-4">
            <h3 class="text-xl font-black font-serif tracking-tight flex items-center gap-2 text-foreground">
              <svg
                class="w-5 h-5 text-accent"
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
              Playbook Audit
            </h3>
            <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1">
              Pre-Signature Engine
            </p>
          </div>

          {riskScore === null
            ? (
              <div class="p-6 border border-dashed border-border/10 rounded-xl bg-foreground/20 text-center space-y-4">
                <p class="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                  Agreement Not Audited
                </p>
                <button
                  type="button"
                  onClick={handleAiAudit}
                  disabled={isAnalyzing}
                  class="w-full bg-background/5 hover:bg-background/10 border border-border/10 text-foreground font-bold py-2.5 px-4 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isAnalyzing
                    ? (
                      <>
                        <svg
                          class="w-3 h-3 animate-spin text-accent"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          stroke-width="2"
                        >
                          <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
                        </svg>
                        Analyzing Syntax...
                      </>
                    )
                    : (
                      "Verify Compliance"
                    )}
                </button>
              </div>
            )
            : (
              <div class="space-y-6 animate-fade-in">
                {/* Risk Gauge */}
                <div class="p-5 border border-border/10 bg-foreground/20 rounded-xl relative overflow-hidden">
                  <div
                    class={`absolute inset-0 opacity-10 ${
                      riskScore > 60
                        ? "bg-rose-500"
                        : riskScore > 30
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                    }`}
                  >
                  </div>
                  <div class="relative z-10">
                    <div class="flex justify-between items-center mb-2">
                      <span class="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                        Risk Level
                      </span>
                      <span
                        class={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                          riskScore > 60
                            ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                            : riskScore > 30
                            ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                            : "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30"
                        }`}
                      >
                        {riskScore > 60
                          ? "CRITICAL"
                          : riskScore > 30
                          ? "WARNING"
                          : "SAFE"}
                      </span>
                    </div>
                    <div class="text-5xl font-serif font-black text-foreground tracking-tighter">
                      {riskScore}%
                    </div>
                  </div>
                </div>

                {/* Flagged Risks */}
                <div class="space-y-4">
                  <h4 class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground border-b border-border/40 pb-2">
                    Flagged Deviations ({flaggedRisks.length})
                  </h4>
                  {flaggedRisks.length === 0
                    ? (
                      <p class="text-xs text-muted-foreground italic bg-foreground/20 p-4 rounded-xl border border-border/5">
                        Zero playbook deviations detected. The protocol is
                        compliant.
                      </p>
                    )
                    : (
                      <div class="space-y-3 max-h-[250px] overflow-y-auto pr-2 custom-scrollbar">
                        {flaggedRisks.map((risk, idx) => (
                          <div
                            key={idx}
                            class="p-4 bg-foreground/40 border border-border/5 rounded-xl space-y-2"
                          >
                            <div class="flex justify-between items-center mb-1">
                              <span class="text-[10px] font-mono font-bold uppercase text-primary">
                                {risk.field}
                              </span>
                              <span
                                class={`text-[9px] font-bold px-1.5 py-0.5 rounded border ${
                                  risk.severity === "HIGH"
                                    ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                                    : "bg-amber-500/10 text-amber-400 border-amber-500/30"
                                }`}
                              >
                                {risk.severity}
                              </span>
                            </div>
                            <p class="text-xs font-medium text-foreground leading-relaxed">
                              {risk.message}
                            </p>
                            {risk.option && (
                              <div class="mt-2 p-2 bg-primary/10 border border-primary/20 rounded-md">
                                <p class="text-[10px] text-primary leading-normal font-medium">
                                  <span class="font-bold uppercase tracking-wider">
                                    Fix:
                                  </span>{" "}
                                  {risk.option}
                                </p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                </div>

                {/* Smart Suggestions */}
                {Object.keys(suggestions).length > 0 && (
                  <div class="space-y-4 border-t border-border/40 pt-4">
                    <h4 class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                      Quick Remedies
                    </h4>
                    <div class="space-y-3">
                      {Object.entries(suggestions).map(([field, text]) => (
                        <div
                          key={field}
                          class="p-4 bg-foreground/40 border border-border/5 rounded-xl space-y-3"
                        >
                          <div class="flex justify-between items-center">
                            <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                              {field}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                applySuggestion(field as keyof MouFormData)}
                              class="text-[9px] font-black uppercase tracking-wider text-primary bg-primary/10 hover:bg-primary hover:text-primary-foreground border border-primary/20 px-2.5 py-1 rounded transition-colors"
                            >
                              Inject Clause
                            </button>
                          </div>
                          <p class="text-xs italic text-muted-foreground line-clamp-3">
                            "{text}"
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleAiAudit}
                  disabled={isAnalyzing}
                  class="w-full bg-transparent hover:bg-background/5 border border-border/10 text-muted-foreground hover:text-foreground font-bold py-3 rounded-xl transition-colors text-xs flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {isAnalyzing ? "Re-Evaluating..." : "Refresh Audit Metrics"}
                </button>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
