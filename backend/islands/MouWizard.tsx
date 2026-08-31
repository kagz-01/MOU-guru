import { useEffect, useRef, useState } from "preact/hooks";
import { emptyTemplateData, MouFormData } from "../utils/templates.ts";
import {
  AGREEMENT_TYPE_CONFIGS,
  type FieldConfig,
  getFieldsForStep,
  getStepLabels,
  getTotalSteps,
} from "../utils/agreement_fields.ts";

type FlaggedRisk = {
  field: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  message: string;
  option: string;
};

interface MouWizardProps {
  initialData?: MouFormData;
  partnerId?: string;
}

interface UserContext {
  previousMous: {
    mou_id: string;
    title: string;
    agreement_type: string;
    party_names: string[];
    governing_law: string;
    description: string;
  }[];
  typeStats: { type: string; count: number }[];
  uniquePartyNames: string[];
  defaultGoverningLaw: string;
  country: string;
  suggestedRef: string;
}

interface FieldSuggestion {
  field: string;
  text: string;
}

export default function MouWizard({ initialData, partnerId }: MouWizardProps) {
  const [step, setStep] = useState(1);
  const [data, setData] = useState<MouFormData>(
    initialData || emptyTemplateData,
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [createdMouId, setCreatedMouId] = useState<string | null>(null);
  const [partnerName, setPartnerName] = useState<string | null>(null);

  // AI Analyzer State
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [riskScore, setRiskScore] = useState<number | null>(null);
  const [flaggedRisks, setFlaggedRisks] = useState<FlaggedRisk[]>([]);
  const [suggestions, setSuggestions] = useState<Record<string, string>>({});

  // Dynamic features state
  const [userContext, setUserContext] = useState<UserContext | null>(null);
  const [fieldSuggestions, setFieldSuggestions] = useState<FieldSuggestion[]>(
    [],
  );
  const [activeSuggestionField, setActiveSuggestionField] = useState<
    string | null
  >(null);
  const [complianceHints, setComplianceHints] = useState<string[]>([]);
  const [historyPrompt, setHistoryPrompt] = useState<string | null>(null);
  const [showPartySuggestions, setShowPartySuggestions] = useState(false);
  const [partySuggestionsIdx, setPartySuggestionsIdx] = useState<number>(0);
  const suggestionTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );
  const complianceTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(
    null,
  );

  // Compute dynamic steps based on agreement type
  const agreementType = data.agreement_type || "Other";
  const dynamicTotalSteps = getTotalSteps(agreementType);
  const totalSteps = 2 + dynamicTotalSteps;
  const stepLabels = getStepLabels(agreementType);

  // Get dynamic fields for current step (map overall step -> field.step)
  // Steps: 1=Agreement Type, 2=Core Details, dynamic fields start at step 3
  // Fields in configs use step numbers like 2,3 so map overall step to field.step = step - 1
  const dynamicFields = step > 2
    ? getFieldsForStep(agreementType, step - 1)
    : [];

  // Fetch user context on mount
  useEffect(() => {
    fetchUserContext();
  }, []);

  // Pre-fill partner when partnerId is provided (from Partner Directory)
  useEffect(() => {
    if (partnerId) {
      fetch(`/api/parties/${partnerId}`)
        .then((r) => r.json())
        .then((d) => {
          if (d.party?.name) {
            setPartnerName(d.party.name);
            setData((prev) => ({
              ...prev,
              party_names: [
                d.party.name,
                ...(prev.party_names || ["", ""]).slice(1),
              ],
            }));
          }
        })
        .catch(() => {});
    }
  }, [partnerId]);

  // Fetch field suggestions when agreement type changes
  useEffect(() => {
    if (data.agreement_type && data.agreement_type !== "Other") {
      checkHistoryPrompt(data.agreement_type);
    }
  }, [data.agreement_type]);

  // Auto-run audit when fields change (debounced 2s)
  const auditTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (step < 2) return; // Don't auto-run on type selection step
    if (auditTimeoutRef.current) clearTimeout(auditTimeoutRef.current);
    auditTimeoutRef.current = setTimeout(() => {
      handleAiAudit();
    }, 2000);
    return () => {
      if (auditTimeoutRef.current) clearTimeout(auditTimeoutRef.current);
    };
  }, [
    data.description,
    data.ip_terms,
    data.renewal_terms,
    data.termination_clause,
    data.governing_law,
    data.binding_metadata,
    data.start_date,
    data.end_date,
    data.agreement_type,
    data.dispute_resolution,
    data.confidentiality_duration,
    data.payment_terms,
    data.sla_metrics,
    data.equity_split,
    data.capital_contributions,
    data.governance_structure,
    data.profit_sharing,
    data.decision_making,
    data.delivery_terms,
    data.quality_standards,
    data.volume_commitments,
  ]);

  const fetchUserContext = async () => {
    try {
      const res = await fetch("/api/mou/context");
      if (res.ok) {
        const d = await res.json();
        if (d.success && d.context) {
          setUserContext(d.context);
          if (!data.reference_no && d.context.suggestedRef) {
            setData((prev) => ({
              ...prev,
              reference_no: d.context.suggestedRef,
            }));
          }
        }
      }
    } catch {
      // Ignore - context is optional enhancement
    }
  };

  const checkHistoryPrompt = (type: string) => {
    if (!userContext) return;
    const stats = userContext.typeStats.find((s) => s.type === type);
    if (stats && stats.count > 0) {
      setHistoryPrompt(
        `You've created ${stats.count} ${type}${
          stats.count > 1 ? "s" : ""
        } before. Reuse a similar structure?`,
      );
    }
  };

  const fetchFieldSuggestions = async (field: string, value: string) => {
    if (!data.agreement_type) return;
    try {
      const res = await fetch("/api/mou/suggest", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          field,
          value,
          agreement_type: data.agreement_type,
        }),
      });
      if (res.ok) {
        const d = await res.json();
        if (d.success) {
          setFieldSuggestions(
            (d.suggestions || []).map((s: string) => ({ field, text: s })),
          );
          setComplianceHints(d.complianceHints || []);
          setActiveSuggestionField(field);
        }
      }
    } catch {
      // Ignore suggestion errors
    }
  };

  const applyFieldSuggestion = (field: string, text: string) => {
    setData((prev) => {
      const prevRecord = prev as Record<string, unknown>;
      return {
        ...prev,
        [field]: prevRecord[field] ? `${prevRecord[field]}\n\n${text}` : text,
      };
    });
    setFieldSuggestions([]);
    setActiveSuggestionField(null);
  };

  const applyHistoryMou = (mou: UserContext["previousMous"][0]) => {
    setData((prev) => ({
      ...prev,
      title: mou.title || prev.title,
      agreement_type: mou.agreement_type || prev.agreement_type,
      party_names: mou.party_names?.length ? mou.party_names : prev.party_names,
      governing_law: mou.governing_law || prev.governing_law,
      description: mou.description || prev.description,
    }));
    setHistoryPrompt(null);
  };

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

    if (suggestionTimeoutRef.current) {
      clearTimeout(suggestionTimeoutRef.current);
    }
    if (name && typeof value === "string" && value.length > 3) {
      suggestionTimeoutRef.current = setTimeout(() => {
        fetchFieldSuggestions(name, value);
      }, 800);
    }

    if (complianceTimeoutRef.current) {
      clearTimeout(complianceTimeoutRef.current);
    }
    if (typeof value === "string") {
      complianceTimeoutRef.current = setTimeout(() => {
        fetchFieldSuggestions(name, value);
      }, 1500);
    }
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
    setError(null);
    setFieldSuggestions([]);
    setComplianceHints([]);

    // Step 1: Agreement Type must be selected
    if (step === 1) {
      if (!data.agreement_type) {
        setError("Please select an agreement type to continue.");
        return;
      }
      setStep(2);
      return;
    }

    // Step 2: Core Details validation
    if (step === 2) {
      // Provide clearer, field-level validation so users can see exactly
      // which fields are missing or invalid.
      const missing: string[] = [];

      if (!data.reference_no || !String(data.reference_no).trim()) {
        missing.push("Reference number");
      }
      if (!data.title || !String(data.title).trim()) {
        missing.push("Agreement title");
      }
      if (!data.business_objective || !String(data.business_objective).trim()) {
        missing.push("Business objective");
      }

      const parties = Array.isArray(data.party_names) ? data.party_names : [];
      const validParties = parties.filter((p) => p && String(p).trim());
      if (validParties.length < 2) {
        missing.push("At least two parties");
      }

      // Validate dates (ensure present and parsable)
      let start: Date | null = null;
      let end: Date | null = null;
      if (!data.start_date) {
        missing.push("Start date");
      } else {
        start = new Date(String(data.start_date));
        if (isNaN(start.getTime())) missing.push("Start date (invalid)");
      }
      if (!data.end_date) {
        missing.push("End date");
      } else {
        end = new Date(String(data.end_date));
        if (isNaN(end.getTime())) missing.push("End date (invalid)");
      }

      if (missing.length > 0) {
        setError(`Please fix these fields: ${missing.join(", ")}`);
        return;
      }

      // Ensure end is after start
      if (start && end && end.getTime() <= start.getTime()) {
        setError("End Date must be after Start Date.");
        return;
      }

      setStep(3);
      return;
    }

    // Dynamic steps: validate required fields
    if (step > 2 && step < totalSteps) {
      const requiredFields = dynamicFields.filter((f) => f.required);
      for (const field of requiredFields) {
        const value = (data as Record<string, unknown>)[field.name];
        if (!value || (typeof value === "string" && !value.trim())) {
          setError(`"${field.label}" is required.`);
          return;
        }
      }
    }

    setStep((prev) => Math.min(prev + 1, totalSteps));
  };

  const prevStep = () => {
    setError(null);
    setFieldSuggestions([]);
    setComplianceHints([]);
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
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.message || "Failed to create MOU");
      }

      const result = await response.json();
      setCreatedMouId(result.mou_id);
      setIsSubmitted(true);
      // No auto-redirect — user will choose their next action via the success panel
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to create agreement",
      );
      setIsSubmitting(false);
    }
  };

  // Render a dynamic field based on config
  const renderDynamicField = (fieldConfig: FieldConfig) => {
    const value =
      (data as Record<string, unknown>)[fieldConfig.name] as string || "";
    const isActive = activeSuggestionField === fieldConfig.name;

    // Get inline warnings for this field
    const fieldWarnings = flaggedRisks.filter((r) =>
      r.field === fieldConfig.name
    );
    const topWarning = fieldWarnings[0];

    return (
      <div class="space-y-2 group relative" key={fieldConfig.name}>
        <div class="flex justify-between items-center mb-1">
          <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
            {fieldConfig.label}
            {fieldConfig.required && " *"}
          </label>
          <div class="flex items-center gap-2">
            {topWarning && (
              <span
                class={`text-[9px] font-bold px-2 py-0.5 rounded-full ${
                  topWarning.severity === "HIGH"
                    ? "bg-rose-500/10 text-rose-400 border border-rose-500/20"
                    : topWarning.severity === "MEDIUM"
                    ? "bg-amber-500/10 text-amber-400 border border-amber-500/20"
                    : "bg-primary/10 text-primary border border-primary/20"
                }`}
              >
                {fieldWarnings.length}{" "}
                {fieldWarnings.length === 1 ? "issue" : "issues"}
              </span>
            )}
            {fieldConfig.bindingField && (
              <button
                type="button"
                onClick={() => handleBindingToggle(fieldConfig.bindingField!)}
                class={`text-[10px] font-bold px-3 py-1 rounded-full border transition-all ${
                  data.binding_metadata[fieldConfig.bindingField!]
                    ? "bg-rose-500/10 text-rose-400 border-rose-500/30"
                    : "bg-foreground/5 text-muted-foreground border-border/10 hover:border-border/20"
                }`}
              >
                {data.binding_metadata[fieldConfig.bindingField!]
                  ? "🔒 BINDING"
                  : "📄 NON-BINDING"}
              </button>
            )}
          </div>
        </div>

        {fieldConfig.type === "textarea"
          ? (
            <div class="relative">
              <textarea
                name={fieldConfig.name}
                value={value}
                onChange={handleChange}
                rows={4}
                placeholder={fieldConfig.placeholder}
                class={`w-full px-6 py-4 bg-background/40 border rounded-[1.5rem] focus:outline-none transition-all font-serif text-base resize-none shadow-inner ${
                  data.binding_metadata[fieldConfig.bindingField || ""]
                    ? "border-rose-500/30 focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/50"
                    : "border-border/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
                }`}
              />
              {fieldSuggestions.filter((s) => s.field === fieldConfig.name)
                    .length >
                  0 && (
                <button
                  type="button"
                  onClick={() => {
                    const s = fieldSuggestions.find(
                      (s) => s.field === fieldConfig.name,
                    );
                    if (s) applyFieldSuggestion(fieldConfig.name, s.text);
                  }}
                  class="absolute bottom-3 right-3 text-[9px] font-bold uppercase tracking-wider text-primary bg-primary/10 hover:bg-primary hover:text-primary-foreground border border-primary/20 px-2.5 py-1 rounded-lg transition-colors"
                >
                  ✨ AI Suggest
                </button>
              )}
            </div>
          )
          : fieldConfig.type === "select"
          ? (
            <select
              name={fieldConfig.name}
              value={value}
              onChange={handleChange}
              class="w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-serif text-base shadow-inner"
            >
              <option value="">{fieldConfig.placeholder || "Select..."}</option>
              {fieldConfig.options?.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          )
          : fieldConfig.type === "checkbox"
          ? (
            <label class="relative flex items-center px-6 py-5 border border-border/10 bg-background/40 rounded-[1.5rem] w-full hover:border-primary/30 cursor-pointer transition-all group shadow-inner">
              <input
                type="checkbox"
                name={fieldConfig.name}
                checked={!!value}
                onChange={handleChange}
                class="w-5 h-5 rounded border-border/20 bg-background/60 text-primary focus:ring-primary focus:ring-offset-background cursor-pointer"
              />
              <span class="ml-4 block text-xs text-muted-foreground flex-1 cursor-pointer group-hover:text-primary transition-colors">
                {fieldConfig.description}
              </span>
            </label>
          )
          : (
            <input
              type={fieldConfig.type}
              name={fieldConfig.name}
              value={value}
              onChange={handleChange}
              placeholder={fieldConfig.placeholder}
              class={`w-full px-6 py-4 bg-background/40 border rounded-full focus:outline-none transition-all font-serif text-base shadow-inner ${
                data.binding_metadata[fieldConfig.bindingField || ""]
                  ? "border-rose-500/30 focus:border-rose-500/50 focus:ring-1 focus:ring-rose-500/50"
                  : "border-border/10 focus:border-primary/50 focus:ring-1 focus:ring-primary/50"
              }`}
            />
          )}

        {isActive && complianceHints.length > 0 && (
          <div class="mt-2 p-3 bg-primary/5 border border-primary/10 rounded-xl text-xs text-muted-foreground space-y-1 animate-fade-in">
            {complianceHints.map((hint, i) => <p key={i}>💡 {hint}</p>)}
          </div>
        )}

        {/* Inline field warnings */}
        {fieldWarnings.length > 0 && (
          <div class="mt-2 space-y-1 animate-fade-in">
            {fieldWarnings.map((warning, i) => (
              <div
                key={i}
                class={`p-2 rounded-lg text-[11px] flex items-start gap-2 ${
                  warning.severity === "HIGH"
                    ? "bg-rose-500/5 border border-rose-500/10 text-rose-400"
                    : warning.severity === "MEDIUM"
                    ? "bg-amber-500/5 border border-amber-500/10 text-amber-400"
                    : "bg-primary/5 border border-primary/10 text-primary"
                }`}
              >
                <span class="shrink-0 mt-0.5">
                  {warning.severity === "HIGH"
                    ? "⚠️"
                    : warning.severity === "MEDIUM"
                    ? "⚡"
                    : "💡"}
                </span>
                <span>{warning.message}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  // Step 1: Agreement Type Selection
  const renderTypeSelection = () => (
    <div class="space-y-8 animate-fade-in">
      <div class="text-center space-y-2">
        <h3 class="text-lg font-serif font-bold text-foreground">
          What type of agreement are you creating?
        </h3>
        <p class="text-sm text-muted-foreground">
          Select the agreement type to configure the appropriate fields and
          legal terms.
        </p>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Object.values(AGREEMENT_TYPE_CONFIGS).map((config) => (
          <button
            type="button"
            key={config.id}
            onClick={() => {
              setData((prev) => ({ ...prev, agreement_type: config.id }));
            }}
            class={`p-6 rounded-2xl border-2 text-left transition-all ${
              data.agreement_type === config.id
                ? "border-primary bg-primary/10 shadow-lg shadow-primary/10"
                : "border-border/20 bg-background/40 hover:border-primary/30 hover:bg-primary/5"
            }`}
          >
            <div class="flex items-start gap-4">
              <span class="text-3xl">{config.icon}</span>
              <div class="flex-1">
                <h4 class="font-bold text-foreground">{config.label}</h4>
                <p class="text-xs text-muted-foreground mt-1">
                  {config.description}
                </p>
                <div class="mt-3 flex items-center gap-2">
                  {config.defaultConfidentiality && (
                    <span class="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                      Confidential
                    </span>
                  )}
                  {config.defaultBinding.description && (
                    <span class="text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      Binding
                    </span>
                  )}
                </div>
              </div>
            </div>
          </button>
        ))}
      </div>
    </div>
  );

  // Step 2: Core Details
  const renderCoreDetails = () => (
    <div class="space-y-8 animate-fade-in">
      {/* History Prompt Banner */}
      {historyPrompt && (
        <div class="p-4 bg-primary/5 border border-primary/20 rounded-2xl flex items-center justify-between animate-fade-in">
          <div class="flex items-center gap-3">
            <span class="text-xl">📋</span>
            <p class="text-sm text-foreground">{historyPrompt}</p>
          </div>
          <div class="flex gap-2">
            <button
              type="button"
              onClick={() => {
                if (userContext?.previousMous.length) {
                  const last = userContext.previousMous.find(
                    (m) => m.agreement_type === data.agreement_type,
                  );
                  if (last) applyHistoryMou(last);
                }
              }}
              class="text-xs font-bold px-4 py-2 bg-primary/10 text-primary border border-primary/20 rounded-xl hover:bg-primary hover:text-primary-foreground transition-colors"
            >
              Reuse
            </button>
            <button
              type="button"
              onClick={() => setHistoryPrompt(null)}
              class="text-xs font-bold px-4 py-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2 group">
          <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
            Reference Number *
          </label>
          <input
            type="text"
            name="reference_no"
            value={data.reference_no}
            onChange={handleChange}
            placeholder={userContext?.suggestedRef || "e.g. MOU-2026-001"}
            class="w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-mono text-sm shadow-inner"
          />
        </div>
        <div class="space-y-2 group">
          <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
            Agreement Title *
          </label>
          <input
            type="text"
            name="title"
            value={data.title}
            onChange={handleChange}
            placeholder="e.g. Partnership Agreement with TechCorp"
            class="w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-serif text-base shadow-inner"
          />
        </div>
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

      <div class="space-y-2 group">
        <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4 mb-3">
          Parties *
        </label>
        {partnerName && (
          <p class="text-xs text-primary pl-4 mb-2">
            Pre-filled from Partner Directory:{" "}
            <span class="font-bold">{partnerName}</span>
          </p>
        )}
        <div class="space-y-3">
          {(data.party_names || ["", ""]).map((p, idx) => (
            <div class="flex items-center gap-3 relative" key={idx}>
              <div class="flex-1 relative">
                <input
                  type="text"
                  value={p || ""}
                  onChange={(e) => {
                    const current = data.party_names || ["", ""];
                    const next = [...current];
                    next[idx] = (e.target as HTMLInputElement).value;
                    setData((prev) => ({ ...prev, party_names: next }));
                  }}
                  onFocus={() => {
                    setPartySuggestionsIdx(idx);
                    setShowPartySuggestions(true);
                  }}
                  onBlur={() =>
                    setTimeout(() =>
                      setShowPartySuggestions(false), 200)}
                  placeholder={`Party ${idx + 1} name`}
                  class="w-full px-6 py-4 bg-background/40 border border-border/30 rounded-full focus:border-primary/50 focus:ring-1 focus:ring-primary/30 focus:bg-background/60 focus:outline-none transition-all font-serif text-base shadow-inner"
                />
                {showPartySuggestions &&
                    partySuggestionsIdx === idx &&
                    userContext?.uniquePartyNames.length
                  ? (
                    <div class="absolute top-full left-0 right-0 mt-1 bg-background border border-border/20 rounded-xl shadow-xl z-30 max-h-40 overflow-y-auto">
                      {userContext.uniquePartyNames
                        .filter((name) =>
                          !data.party_names?.includes(name) &&
                          name.toLowerCase().includes((p || "").toLowerCase())
                        )
                        .slice(0, 5)
                        .map((name) => (
                          <button
                            type="button"
                            key={name}
                            onMouseDown={() => {
                              const current = data.party_names || ["", ""];
                              const next = [...current];
                              next[idx] = name;
                              setData((prev) => ({
                                ...prev,
                                party_names: next,
                              }));
                              setShowPartySuggestions(false);
                            }}
                            class="w-full text-left px-4 py-2 text-sm text-foreground hover:bg-primary/10 transition-colors"
                          >
                            {name}
                          </button>
                        ))}
                    </div>
                  )
                  : null}
              </div>
              <button
                type="button"
                onClick={() => {
                  const current = data.party_names || [];
                  if (current.length <= 1) {
                    setData((prev) => ({ ...prev, party_names: [""] }));
                    return;
                  }
                  const next = [...current];
                  next.splice(idx, 1);
                  setData((prev) => ({ ...prev, party_names: next }));
                }}
                class="px-4 py-2 text-sm rounded-full border hover:bg-rose-500/5"
              >
                Remove
              </button>
            </div>
          ))}
          <button
            type="button"
            onClick={() => {
              const current = data.party_names || [];
              setData((prev) => ({ ...prev, party_names: [...current, ""] }));
            }}
            class="mt-2 px-4 py-2 rounded-full bg-background/10 hover:bg-background/20"
          >
            + Add another party
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div class="space-y-2 group">
          <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
            Start Date *
          </label>
          <input
            type="date"
            name="start_date"
            value={data.start_date}
            onChange={handleChange}
            class={`w-full px-6 py-4 bg-background/40 border rounded-full focus:outline-none transition-all font-mono text-sm shadow-inner [color-scheme:dark] ${
              flaggedRisks.some((r) => r.field === "start_date")
                ? "border-amber-500/30 focus:border-amber-500/50"
                : "border-border/30 focus:border-primary/50 focus:ring-1 focus:ring-primary/30"
            }`}
          />
          {flaggedRisks
            .filter((r) => r.field === "start_date")
            .map((r, i) => (
              <div
                key={i}
                class={`mt-1 p-2 rounded-lg text-[11px] flex items-start gap-2 ${
                  r.severity === "HIGH"
                    ? "bg-rose-500/5 border border-rose-500/10 text-rose-400"
                    : "bg-amber-500/5 border border-amber-500/10 text-amber-400"
                }`}
              >
                <span class="shrink-0">⚠️</span>
                <span>{r.message}</span>
              </div>
            ))}
        </div>
        <div class="space-y-2 group">
          <label class="block text-[10px] font-bold uppercase tracking-widest text-muted-foreground group-focus-within:text-primary transition-colors pl-4">
            End Date *
          </label>
          <input
            type="date"
            name="end_date"
            value={data.end_date}
            onChange={handleChange}
            class={`w-full px-6 py-4 bg-background/40 border rounded-full focus:outline-none transition-all font-mono text-sm shadow-inner [color-scheme:dark] ${
              flaggedRisks.some((r) => r.field === "end_date")
                ? "border-amber-500/30 focus:border-amber-500/50"
                : "border-border/30 focus:border-primary/50 focus:ring-1 focus:ring-primary/30"
            }`}
          />
          {flaggedRisks
            .filter((r) => r.field === "end_date")
            .map((r, i) => (
              <div
                key={i}
                class={`mt-1 p-2 rounded-lg text-[11px] flex items-start gap-2 ${
                  r.severity === "HIGH"
                    ? "bg-rose-500/5 border border-rose-500/10 text-rose-400"
                    : "bg-amber-500/5 border border-amber-500/10 text-amber-400"
                }`}
              >
                <span class="shrink-0">⚠️</span>
                <span>{r.message}</span>
              </div>
            ))}
        </div>
      </div>
    </div>
  );

  // Review Step: Summary of all fields
  const renderReview = () => {
    const config = AGREEMENT_TYPE_CONFIGS[data.agreement_type];
    const allFields = config?.fields || [];

    const highRisks = flaggedRisks.filter((r) => r.severity === "HIGH");
    const mediumRisks = flaggedRisks.filter((r) => r.severity === "MEDIUM");
    const lowRisks = flaggedRisks.filter((r) => r.severity === "LOW");

    return (
      <div class="space-y-8 animate-fade-in">
        <div class="text-center space-y-2">
          <h3 class="text-lg font-serif font-bold text-foreground">
            Review & Create Draft
          </h3>
          <p class="text-sm text-muted-foreground">
            Verify all details below. This creates a draft — you'll invite and
            verify parties next on the execution page.
          </p>
        </div>

        {/* Compliance Summary */}
        {flaggedRisks.length > 0 && (
          <div class="p-4 bg-foreground/20 rounded-xl border border-border/10 space-y-3">
            <div class="flex items-center justify-between">
              <h4 class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                Compliance Summary
              </h4>
              <span class="text-xs font-bold text-foreground">
                Risk Score: {riskScore}%
              </span>
            </div>
            <div class="flex gap-4">
              {highRisks.length > 0 && (
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-rose-500" />
                  <span class="text-xs text-rose-400">
                    {highRisks.length} Critical
                  </span>
                </div>
              )}
              {mediumRisks.length > 0 && (
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-amber-500" />
                  <span class="text-xs text-amber-400">
                    {mediumRisks.length} Warning
                  </span>
                </div>
              )}
              {lowRisks.length > 0 && (
                <div class="flex items-center gap-2">
                  <span class="w-2 h-2 rounded-full bg-primary" />
                  <span class="text-xs text-primary">
                    {lowRisks.length} Info
                  </span>
                </div>
              )}
            </div>
            {highRisks.length > 0 && (
              <div class="p-3 bg-rose-500/5 border border-rose-500/10 rounded-lg">
                <p class="text-xs text-rose-400 font-medium">
                  ⚠️ {highRisks.length}{" "}
                  critical issues should be resolved before proceeding.
                </p>
              </div>
            )}
          </div>
        )}

        {/* Agreement Summary */}
        <div class="space-y-4">
          <div class="p-4 bg-foreground/20 rounded-xl border border-border/10">
            <div class="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Type
                </span>
                <p class="text-foreground font-medium mt-1">
                  {config?.icon} {config?.label || data.agreement_type}
                </p>
              </div>
              <div>
                <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Reference
                </span>
                <p class="text-foreground font-mono text-xs mt-1">
                  {data.reference_no}
                </p>
              </div>
              <div class="col-span-2">
                <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Title
                </span>
                <p class="text-foreground font-serif mt-1">{data.title}</p>
              </div>
              <div class="col-span-2">
                <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Parties
                </span>
                <p class="text-foreground mt-1">
                  {(data.party_names || []).filter(Boolean).join(" & ")}
                </p>
              </div>
              <div>
                <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Duration
                </span>
                <p class="text-foreground font-mono text-xs mt-1">
                  {data.start_date} → {data.end_date}
                </p>
              </div>
              <div>
                <span class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                  Objective
                </span>
                <p class="text-foreground text-xs mt-1">
                  {data.business_objective}
                </p>
              </div>
            </div>
          </div>

          {/* Dynamic Fields Summary */}
          {allFields.length > 0 && (
            <div class="p-4 bg-foreground/20 rounded-xl border border-border/10">
              <h4 class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
                Agreement Terms
              </h4>
              <div class="space-y-3">
                {allFields.map((field) => {
                  const value = (data as Record<string, unknown>)[field.name];
                  if (!value || (typeof value === "string" && !value.trim())) {
                    return null;
                  }
                  return (
                    <div
                      key={field.name}
                      class="flex justify-between items-start gap-4"
                    >
                      <span class="text-xs text-muted-foreground shrink-0">
                        {field.label}
                      </span>
                      <span class="text-xs text-foreground text-right">
                        {typeof value === "boolean"
                          ? value ? "Yes" : "No"
                          : String(value).length > 100
                          ? `${String(value).slice(0, 100)}...`
                          : String(value)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Binding Status */}
          <div class="p-4 bg-foreground/20 rounded-xl border border-border/10">
            <h4 class="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-3">
              Binding Status
            </h4>
            <div class="flex flex-wrap gap-2">
              {Object.entries(data.binding_metadata).map(([field, isBound]) => {
                if (!isBound) return null;
                return (
                  <span
                    key={field}
                    class="text-[10px] font-bold px-3 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/20"
                  >
                    🔒 {field.replace(/_/g, " ")}
                  </span>
                );
              })}
            </div>
          </div>

          {/* Next Steps */}
          <div class="p-4 bg-primary/5 rounded-xl border border-primary/10 space-y-3">
            <h4 class="text-[10px] font-bold uppercase tracking-widest text-primary">
              What Happens Next
            </h4>
            <div class="grid grid-cols-1 sm:grid-cols-5 gap-2">
              {[
                { icon: "📝", label: "Create Draft", active: true },
                { icon: "📨", label: "Invite Parties" },
                { icon: "🪪", label: "Verify Identity" },
                { icon: "✍️", label: "Sign Clauses" },
                { icon: "🔒", label: "Finalize & Anchor" },
              ].map((s, i) => (
                <div
                  key={i}
                  class={`flex flex-col items-center gap-1 p-2 rounded-lg ${
                    s.active
                      ? "bg-primary/10 border border-primary/20"
                      : "bg-foreground/10"
                  }`}
                >
                  <span class="text-lg">{s.icon}</span>
                  <span class="text-[10px] font-bold text-center text-muted-foreground">
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
            <p class="text-[11px] text-muted-foreground">
              After creating this draft, you'll be taken to the execution page
              where you can invite parties, verify their identities, collect
              signatures, and finalize the agreement.
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div class="relative">
      {/* Success Toast Overlay */}
      {isSubmitted && createdMouId && (
        <div class="fixed inset-0 z-[100] flex items-center justify-center bg-background/80 backdrop-blur-md animate-fade-in">
          <div class="backdrop-blur-xl p-8 rounded-[2rem] border border-emerald-500/30 shadow-2xl shadow-emerald-500/10 text-center max-w-md w-full mx-4 space-y-6">
            {/* Success icon */}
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

            <div>
              <h3 class="text-2xl font-serif font-black text-foreground mb-2">
                Draft Created ✓
              </h3>
              <p class="text-sm text-muted-foreground">
                Your MOU draft is saved and ready. Now invite the other parties
                to review, verify, and sign.
              </p>
            </div>

            {/* Next-steps flow indicator */}
            <div class="flex items-center justify-center gap-1 text-[10px] font-bold uppercase tracking-wider">
              {["Invite", "Verify", "Approve", "Sign", "Finalize"].map((
                s,
                i,
              ) => (
                <>
                  <span
                    key={s}
                    class={`px-2 py-1 rounded-full ${
                      i === 0
                        ? "bg-primary text-primary-foreground"
                        : "bg-border/30 text-muted-foreground"
                    }`}
                  >
                    {s}
                  </span>
                  {i < 4 && (
                    <span key={`arrow-${i}`} class="text-muted-foreground/40">
                      →
                    </span>
                  )}
                </>
              ))}
            </div>

            {/* Action buttons */}
            <div class="flex flex-col gap-3">
              <a
                href={`/mou/${createdMouId}?action=invite`}
                class="w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-primary text-primary-foreground font-bold text-sm hover:opacity-90 active:scale-[0.98] transition-all shadow-[0_0_20px_rgba(var(--primary),0.3)]"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2.5"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M12 4v16m8-8H4"
                  />
                </svg>
                Invite Parties Now →
              </a>

              <a
                href={`/mou/${createdMouId}`}
                class="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-border/40 text-foreground font-semibold text-sm hover:bg-border/20 transition-all"
              >
                <svg
                  class="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  stroke-width="2"
                >
                  <path
                    stroke-linecap="round"
                    stroke-linejoin="round"
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                View Agreement
              </a>

              <a
                href="/dashboard"
                class="w-full text-center text-xs text-muted-foreground hover:text-foreground transition-colors py-1"
              >
                ← Back to Dashboard
              </a>
            </div>
          </div>
        </div>
      )}

      <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start relative z-10 text-foreground">
        {/* Wizard Form Container */}
        <div class="lg:col-span-2 backdrop-blur-xl rounded-[2rem] border border-border/40 overflow-hidden flex flex-col shadow-2xl transition-all">
          {/* Progress Header */}
          <div class="bg-foreground/20 px-8 py-8 border-b border-border/40 relative">
            <div
              class="absolute bottom-0 left-0 h-1 bg-primary transition-all duration-500 rounded-r-full"
              style={{ width: `${(step / totalSteps) * 100}%` }}
            />
            <div class="flex flex-col sm:flex-row sm:justify-between sm:items-end gap-4">
              <div>
                <h2 class="text-3xl font-black font-serif tracking-tight mb-1 text-foreground">
                  Initialize Agreement
                </h2>
                <p class="text-xs font-bold uppercase tracking-widest text-primary">
                  {stepLabels[step - 1] || `Step ${step}`} ({step}/{totalSteps})
                </p>
              </div>
              <div class="flex items-center gap-2 font-mono text-xs text-muted-foreground/70">
                {stepLabels.map((label, i) => (
                  <span
                    key={i}
                    class={`px-2 py-1 rounded-full transition-colors ${
                      step >= i + 1
                        ? "bg-primary/20 text-primary border border-primary/30"
                        : "bg-background/10 text-muted-foreground/50 border border-border/10"
                    }`}
                  >
                    {label}
                  </span>
                ))}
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

            <div class="min-h-[400px]">
              {step === 1 && renderTypeSelection()}
              {step === 2 && renderCoreDetails()}
              {step > 2 && step < totalSteps && (
                <div class="space-y-8 animate-fade-in">
                  {dynamicFields.map((fieldConfig) =>
                    renderDynamicField(fieldConfig)
                  )}
                  {dynamicFields.length === 0 && (
                    <div class="text-center py-12 text-muted-foreground">
                      <p class="text-sm">No additional fields for this step.</p>
                    </div>
                  )}
                </div>
              )}
              {step === totalSteps && renderReview()}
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
                ← Back
              </button>

              {step < totalSteps
                ? (
                  <button
                    type="button"
                    onClick={nextStep}
                    class="bg-background/10 hover:bg-background/20 text-foreground font-bold py-2.5 px-8 rounded-full transition-colors"
                  >
                    {step === 1 ? "Select & Continue →" : "Continue →"}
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
                          Creating Draft...
                        </>
                      )
                      : (
                        "Create Draft & Continue to Execution →"
                      )}
                  </button>
                )}
            </div>
          </form>
        </div>

        {/* AI Playbook Audit Sidebar */}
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
                        Analyzing...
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
                <div class="p-5 border border-border/10 bg-foreground/20 rounded-xl relative overflow-hidden">
                  <div
                    class={`absolute inset-0 opacity-10 ${
                      riskScore > 60
                        ? "bg-rose-500"
                        : riskScore > 30
                        ? "bg-amber-500"
                        : "bg-emerald-500"
                    }`}
                  />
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
                  {isAnalyzing ? "Re-Evaluating..." : "Refresh Audit"}
                </button>
              </div>
            )}
        </div>
      </div>
    </div>
  );
}
