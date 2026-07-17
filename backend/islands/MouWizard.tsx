// islands/MouWizard.tsx
import { useState } from "preact/hooks";

type FormData = {
  reference_no: string;
  title: string;
  start_date: string;
  end_date: string;
  description: string;
  governing_law: string;
  confidentiality: boolean;
  ip_terms: string;
  renewal_terms: string;
  termination_clause: string;
  owning_department_id: number;
  binding_metadata: Record<string, boolean>;
};

const initialData: FormData = {
  reference_no: "",
  title: "",
  start_date: "",
  end_date: "",
  description: "",
  governing_law: "",
  confidentiality: false,
  ip_terms: "",
  renewal_terms: "",
  termination_clause: "",
  owning_department_id: 1,
  binding_metadata: {
    description: false,
    governing_law: false,
    ip_terms: false,
    renewal_terms: false,
    termination_clause: false,
  },
};

type FlaggedRisk = {
  field: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  message: string;
  option: string;
};

export default function MouWizard() {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<FormData>(initialData);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // AI Analyzer State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [riskScore, setRiskScore] = useState<number | null>(null);
  const [flaggedRisks, setFlaggedRisks] = useState<FlaggedRisk[]>([]);
  const [suggestions, setSuggestions] = useState<Record<string, string>>({});
  const [isExtracting, setIsExtracting] = useState(false);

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
        !data.reference_no || !data.title || !data.start_date || !data.end_date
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

  const applySuggestion = (field: keyof FormData) => {
    if (suggestions[field]) {
      setData((prev) => ({
        ...prev,
        [field]: prev[field]
          ? `${prev[field]}\n\n${suggestions[field]}`
          : suggestions[field],
      }));
      // Remove this suggestion from UI list
      setSuggestions((prev) => {
        const next = { ...prev };
        delete next[field];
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

    try {
      const response = await fetch("/api/mou/extract", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Failed to extract data from document.");
      }

      const result = await response.json();

      // Auto-populate the form
      setData((prev) => ({
        ...prev,
        title: result.title || prev.title,
        description: result.description || prev.description,
        start_date: result.start_date || prev.start_date,
        end_date: result.end_date || prev.end_date,
        governing_law: result.governing_law || prev.governing_law,
      }));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to extract document",
      );
    } finally {
      setIsExtracting(false);
      // Reset input
      target.value = "";
    }
  };

  const handleSubmit = async (e: Event) => {
    e.preventDefault();
    if (step !== totalSteps) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/mou/create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Failed to create MOU");
      }

      const result = await response.json();
      globalThis.location.href = `/mou/${result.mou_id}`;
    } catch (err) {
      const errMessage = err instanceof Error
        ? err.message
        : "Failed to create protocol";
      setError(errMessage);
      setIsSubmitting(false);
    }
  };

  return (
    <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
      {/* Wizard Form Container (2/3 width on desktop) */}
      <div class="lg:col-span-2 border-4 border-foreground bg-background overflow-hidden animate-slide-up shadow-[12px_12px_0px_0px_currentColor]">
        {/* Progress Header */}
        <div class="bg-foreground text-background px-8 md:px-12 py-8 border-b-4 border-foreground flex flex-col sm:flex-row sm:justify-between sm:items-end relative">
          <div
            class="absolute bottom-0 left-0 h-2 bg-primary transition-all duration-500"
            style={{ width: `${(step / totalSteps) * 100}%` }}
          >
          </div>
          <div>
            <h2 class="text-4xl font-black font-serif uppercase tracking-tighter mb-2">
              Establish Protocol
            </h2>
            <p class="text-xs font-bold uppercase tracking-widest opacity-70">
              Phase {step} // {totalSteps}: {step === 1
                ? "Base Parameters"
                : step === 2
                ? "Legal Boundaries"
                : "Termination Rules"}
            </p>
          </div>
          <div class="hidden sm:flex gap-4 font-mono font-black text-2xl mt-4 sm:mt-0 opacity-50">
            [{step}/{totalSteps}]
          </div>
        </div>

        <form onSubmit={handleSubmit} class="p-8 md:p-12">
          {error && (
            <div class="mb-8 p-6 bg-red-950/20 text-red-500 border-2 border-red-500 flex items-start gap-4 animate-fade-in shadow-[4px_4px_0px_0px_currentColor]">
              <span class="font-bold text-lg">!</span>
              <p class="text-xs font-bold uppercase tracking-widest pt-0.5">
                {error}
              </p>
            </div>
          )}

          {/* Form Steps */}
          <div class="min-h-[400px]">
            {/* Step 1: Core Details */}
            {step === 1 && (
              <div class="space-y-8 animate-fade-in">
                {/* AI Document Upload */}
                <div class="p-6 border-2 border-dashed border-primary/50 bg-primary/5 hover:bg-primary/10 transition-colors relative group">
                  <div class="flex items-center gap-4">
                    <div class="w-12 h-12 bg-primary text-primary-foreground flex items-center justify-center font-bold text-xl">
                      ⚡
                    </div>
                    <div>
                      <h4 class="font-bold uppercase tracking-widest text-sm">
                        AI Auto-Extract
                      </h4>
                      <p class="text-xs text-muted-foreground mt-1">
                        Upload a drafted MOU PDF or Word document to
                        auto-populate fields below.
                      </p>
                    </div>
                  </div>
                  <input
                    type="file"
                    accept=".pdf,.docx,.txt"
                    onChange={handleFileUpload}
                    disabled={isExtracting}
                    class="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-wait"
                  />
                  {isExtracting && (
                    <div class="absolute inset-0 bg-background/80 flex items-center justify-center font-bold uppercase tracking-widest text-primary animate-pulse">
                      Analyzing Document...
                    </div>
                  )}
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div class="space-y-3">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Protocol Reference [REF-NO] *
                    </label>
                    <input
                      type="text"
                      name="reference_no"
                      value={data.reference_no}
                      onChange={handleChange}
                      placeholder="e.g. MOU-2026-001"
                      class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-mono text-lg"
                    />
                  </div>
                  <div class="space-y-3">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Strategic Designation *
                    </label>
                    <input
                      type="text"
                      name="title"
                      value={data.title}
                      onChange={handleChange}
                      placeholder="Partnership with..."
                      class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-serif text-xl"
                    />
                  </div>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div class="space-y-3">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Initiation Vector *
                    </label>
                    <input
                      type="date"
                      name="start_date"
                      value={data.start_date}
                      onChange={handleChange}
                      class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-mono text-lg"
                    />
                  </div>
                  <div class="space-y-3">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Termination Vector *
                    </label>
                    <input
                      type="date"
                      name="end_date"
                      value={data.end_date}
                      onChange={handleChange}
                      class="w-full px-6 py-4 bg-transparent border-2 border-border focus:border-foreground focus:outline-none transition-colors font-mono text-lg"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Legal Terms */}
            {step === 2 && (
              <div class="space-y-8 animate-fade-in">
                <div class="space-y-3">
                  <div class="flex justify-between items-center">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      Strategic Overview & Intent
                    </label>
                    <button
                      type="button"
                      onClick={() => handleBindingToggle("description")}
                      class={`text-[10px] font-bold px-3 py-1 border transition-colors ${
                        data.binding_metadata.description
                          ? "bg-rose-600 text-white border-rose-600"
                          : "border-border text-muted-foreground hover:border-foreground"
                      }`}
                    >
                      {data.binding_metadata.description
                        ? "🔒 BINDING"
                        : "📄 NON-BINDING"}
                    </button>
                  </div>
                  <textarea
                    name="description"
                    value={data.description}
                    onChange={handleChange}
                    rows={5}
                    placeholder="Explicitly define the scope..."
                    class={`w-full px-6 py-4 bg-transparent border-2 focus:outline-none transition-colors font-serif text-lg resize-none ${
                      data.binding_metadata.description
                        ? "border-rose-500 focus:border-rose-600"
                        : "border-border focus:border-foreground"
                    }`}
                  >
                  </textarea>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div class="space-y-3">
                    <div class="flex justify-between items-center">
                      <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        Governing Law
                      </label>
                      <button
                        type="button"
                        onClick={() => handleBindingToggle("governing_law")}
                        class={`text-[10px] font-bold px-3 py-1 border transition-colors ${
                          data.binding_metadata.governing_law
                            ? "bg-rose-600 text-white border-rose-600"
                            : "border-border text-muted-foreground hover:border-foreground"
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
                      placeholder="e.g. State of California"
                      class={`w-full px-6 py-4 bg-transparent border-2 focus:outline-none transition-colors font-serif text-lg ${
                        data.binding_metadata.governing_law
                          ? "border-rose-500 focus:border-rose-600"
                          : "border-border focus:border-foreground"
                      }`}
                    />
                  </div>

                  <div class="flex items-end pb-2">
                    <div class="relative flex items-center p-4 border-2 border-border bg-transparent w-full hover:border-foreground cursor-pointer transition-colors group">
                      <input
                        type="checkbox"
                        id="confidentiality"
                        name="confidentiality"
                        checked={data.confidentiality}
                        onChange={handleChange}
                        class="w-6 h-6 outline-none bg-transparent border-2 border-foreground accent-primary cursor-pointer"
                      />
                      <label
                        htmlFor="confidentiality"
                        class="ml-4 block text-xs font-black uppercase tracking-widest flex-1 cursor-pointer group-hover:text-primary transition-colors"
                      >
                        Enforce Strict Confidentiality (Binding)
                      </label>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Lifecycle Rules */}
            {step === 3 && (
              <div class="space-y-8 animate-fade-in">
                <div class="space-y-3">
                  <div class="flex justify-between items-center">
                    <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                      IP Directives
                    </label>
                    <button
                      type="button"
                      onClick={() => handleBindingToggle("ip_terms")}
                      class={`text-[10px] font-bold px-3 py-1 border transition-colors ${
                        data.binding_metadata.ip_terms
                          ? "bg-rose-600 text-white border-rose-600"
                          : "border-border text-muted-foreground hover:border-foreground"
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
                    class={`w-full px-6 py-4 bg-transparent border-2 focus:outline-none transition-colors font-serif text-lg resize-none ${
                      data.binding_metadata.ip_terms
                        ? "border-rose-500 focus:border-rose-600"
                        : "border-border focus:border-foreground"
                    }`}
                  >
                  </textarea>
                </div>

                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div class="space-y-3">
                    <div class="flex justify-between items-center">
                      <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        Renewal Matrix
                      </label>
                      <button
                        type="button"
                        onClick={() => handleBindingToggle("renewal_terms")}
                        class={`text-[10px] font-bold px-3 py-1 border transition-colors ${
                          data.binding_metadata.renewal_terms
                            ? "bg-rose-600 text-white border-rose-600"
                            : "border-border text-muted-foreground hover:border-foreground"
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
                      class={`w-full px-6 py-4 bg-transparent border-2 focus:outline-none transition-colors font-serif text-lg ${
                        data.binding_metadata.renewal_terms
                          ? "border-rose-500 focus:border-rose-600"
                          : "border-border focus:border-foreground"
                      }`}
                    />
                  </div>

                  <div class="space-y-3">
                    <div class="flex justify-between items-center">
                      <label class="block text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                        Termination Clause
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          handleBindingToggle("termination_clause")}
                        class={`text-[10px] font-bold px-3 py-1 border transition-colors ${
                          data.binding_metadata.termination_clause
                            ? "bg-rose-600 text-white border-rose-600"
                            : "border-border text-muted-foreground hover:border-foreground"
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
                      class={`w-full px-6 py-4 bg-transparent border-2 focus:outline-none transition-colors font-serif text-lg ${
                        data.binding_metadata.termination_clause
                          ? "border-rose-500 focus:border-rose-600"
                          : "border-border focus:border-foreground"
                      }`}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Navigation Controls */}
          <div class="flex flex-col-reverse sm:flex-row justify-between items-stretch sm:items-center mt-12 pt-8 border-t-4 border-foreground gap-4">
            <button
              type="button"
              onClick={prevStep}
              disabled={step === 1 || isSubmitting}
              class={`btn-outline ${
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
                  class="btn"
                >
                  Proceed Phase {step + 1} →
                </button>
              )
              : (
                <button
                  type="submit"
                  disabled={isSubmitting}
                  class="btn bg-foreground text-background border-foreground hover:bg-transparent hover:text-foreground shadow-[8px_8px_0px_0px_currentColor] active:translate-y-[4px] active:translate-x-[4px] active:shadow-none"
                >
                  {isSubmitting ? "Executing..." : "Compile & Execute Protocol"}
                </button>
              )}
          </div>
        </form>
      </div>

      {/* AI Playbook Audit Sidebar (1/3 width on desktop) */}
      <div class="lg:col-span-1 border-4 border-foreground bg-background p-6 shadow-[12px_12px_0px_0px_currentColor] space-y-6">
        <div class="border-b-2 border-foreground pb-4">
          <h3 class="text-xl font-black font-serif uppercase tracking-tight flex items-center gap-2">
            <span>🤖 AI Playbook Audit</span>
          </h3>
          <p class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mt-1">
            Pre-Signature Intelligence
          </p>
        </div>

        {riskScore === null
          ? (
            <div class="p-6 border-2 border-dashed border-border text-center space-y-4">
              <p class="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                MOU Draft Not Audited
              </p>
              <button
                type="button"
                onClick={handleAiAudit}
                disabled={isAnalyzing}
                class="btn-outline w-full py-3 text-xs"
              >
                {isAnalyzing
                  ? "Analyzing Clauses..."
                  : "Verify Playbook Compliance"}
              </button>
            </div>
          )
          : (
            <div class="space-y-6">
              {/* Risk Gauge */}
              <div class="p-6 border-2 border-foreground bg-foreground text-background">
                <div class="flex justify-between items-center mb-2">
                  <span class="text-xs font-bold uppercase tracking-widest opacity-80">
                    Risk Level
                  </span>
                  <span
                    class={`text-xs font-black uppercase px-2 py-0.5 ${
                      riskScore > 60
                        ? "bg-rose-500 text-white"
                        : riskScore > 30
                        ? "bg-yellow-500 text-black"
                        : "bg-emerald-500 text-white"
                    }`}
                  >
                    {riskScore > 60
                      ? "CRITICAL"
                      : riskScore > 30
                      ? "WARNING"
                      : "SAFE"}
                  </span>
                </div>
                <div class="text-6xl font-sans font-black tracking-tighter">
                  {riskScore}%
                </div>
              </div>

              {/* Flagged Risks */}
              <div class="space-y-4">
                <h4 class="text-xs font-black uppercase tracking-widest border-b border-border pb-1">
                  Flagged Exceptions ({flaggedRisks.length})
                </h4>
                {flaggedRisks.length === 0
                  ? (
                    <p class="text-xs text-muted-foreground italic">
                      Zero playbook deviations detected.
                    </p>
                  )
                  : (
                    <div class="space-y-4 max-h-[250px] overflow-y-auto pr-2">
                      {flaggedRisks.map((risk, idx) => (
                        <div
                          key={idx}
                          class="p-4 border-2 border-border space-y-2"
                        >
                          <div class="flex justify-between items-center">
                            <span class="text-[10px] font-mono font-bold uppercase text-primary">
                              {risk.field}
                            </span>
                            <span
                              class={`text-[9px] font-bold px-1.5 py-0.5 border ${
                                risk.severity === "HIGH"
                                  ? "border-rose-500 text-rose-500"
                                  : "border-yellow-500 text-yellow-500"
                              }`}
                            >
                              {risk.severity}
                            </span>
                          </div>
                          <p class="text-xs font-medium leading-relaxed">
                            {risk.message}
                          </p>
                          {risk.option && (
                            <p class="text-[10px] text-muted-foreground leading-normal bg-secondary/10 p-2 border border-border">
                              <strong>FIX:</strong> {risk.option}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
              </div>

              {/* Smart Suggestions */}
              {Object.keys(suggestions).length > 0 && (
                <div class="space-y-4 border-t border-border pt-4">
                  <h4 class="text-xs font-black uppercase tracking-widest">
                    Quick Remedies
                  </h4>
                  <div class="space-y-3">
                    {Object.entries(suggestions).map(([field, text]) => (
                      <div
                        key={field}
                        class="p-4 bg-secondary/10 border border-border space-y-2"
                      >
                        <div class="flex justify-between items-center">
                          <span class="text-[10px] font-mono font-bold uppercase tracking-wider text-muted-foreground">
                            {field} suggestion
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              applySuggestion(field as keyof FormData)}
                            class="text-[9px] font-black uppercase tracking-wider text-primary border border-primary px-2 py-0.5 hover:bg-primary hover:text-white transition-colors"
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
                class="btn-outline w-full py-4 text-xs"
              >
                {isAnalyzing ? "Re-Evaluating..." : "Refresh Audit Metrics"}
              </button>
            </div>
          )}
      </div>
    </div>
  );
}
