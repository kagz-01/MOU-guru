// routes/api/mou/analyze.ts
// Phase 3: AI Obligation Extraction & Risk Analysis
import { Handlers } from "$fresh/server.ts";
import * as obligationModel from "../../../../database/models/obligation.ts";
import { hasOpenRouterKey } from "../../../engine/openrouter.ts";

const OLLAMA_URL = Deno.env.get("OLLAMA_URL");
const OLLAMA_MODEL = Deno.env.get("OLLAMA_MODEL") || "llama3";

export const handler: Handlers = {
  async POST(req, _ctx) {
    try {
      const data = await req.json();
      const { mou_id, party_id } = data;

      const shouldPersist = Boolean(mou_id || party_id);
      if (!shouldPersist) {
        console.log(
          "🧪 Running local compliance analysis without persistence for draft review",
        );
      }

      // 1. Extract obligations (Phase 3 primary feature)
      console.log("📋 Extracting obligations from MOU...");
      let obligations: ExtractedObligation[] = [];
      try {
        if (hasOpenRouterKey()) {
          console.log("🤖 Running OpenRouter AI Obligation Extraction...");
          obligations = await extractObligationsWithGemini(data);
        } else if (OLLAMA_URL) {
          console.log("🦙 Running Ollama AI Obligation Extraction...");
          obligations = await extractObligationsWithOllama(data);
        } else {
          console.log("🛡️ Running local rule-based Obligation Extraction...");
          obligations = extractObligationsLocally(data);
        }
      } catch (extractError) {
        console.error(
          "Obligation extraction failed, using fallback:",
          extractError,
        );
        obligations = extractObligationsLocally(data);
      }

      // 2. Run risk analysis (existing feature)
      console.log("🛡️ Running risk analysis...");
      let analysis;
      try {
        if (hasOpenRouterKey()) {
          analysis = await analyzeWithGemini(data);
        } else if (OLLAMA_URL) {
          analysis = await analyzeWithOllama(data);
        } else {
          analysis = buildLocalComplianceAnalysis(data);
        }
      } catch (err) {
        console.error("Risk analysis failed:", err);
        analysis = buildLocalComplianceAnalysis(data);
      }

      // 3. Store obligations in database atomically using a transactional batch
      let storedObligations: obligationModel.Obligation[] = [];
      if (shouldPersist) {
        console.log(
          `💾 Attempting to store ${obligations.length} obligations in database (transactional batch)...`,
        );

        const obligationsToInsert = obligations.map((o) => ({
          mou_id,
          responsible_party_id: o.responsible_party_id || party_id,
          title: String(o.title || "Untitled").trim(),
          description: String(o.description || "").trim(),
          obligation_type: o.type || null,
          due_date: new Date(o.due_date),
          due_date_type: o.due_date_type || (o.due_date ? "fixed" : "relative"),
          recurring_pattern: (o.recurring_pattern as
            | "monthly"
            | "quarterly"
            | "annually") || null,
          status: "Pending",
          extracted_by_ai: true,
          ai_confidence_score: Number.isFinite(o.confidence_score)
            ? o.confidence_score
            : 0.0,
          reminder_days_before: o.reminder_days_before ?? 7,
        }));

        const invalid = obligationsToInsert.filter((o) =>
          !o.title || !o.description || Number.isNaN(o.due_date.getTime())
        );
        if (invalid.length > 0) {
          console.error(
            "Aborting batch insert: some obligations failed validation",
            {
              invalidCount: invalid.length,
              sampleInvalid: invalid.slice(0, 3),
            },
          );
        } else if (obligationsToInsert.length > 0) {
          try {
            storedObligations = await obligationModel.createObligationsBatch(
              obligationsToInsert as unknown as Omit<
                obligationModel.Obligation,
                "obligation_id" | "created_at" | "updated_at"
              >[],
            );
          } catch (batchErr) {
            console.error("Transactional batch insert failed:", batchErr);
          }
        }
      }

      return new Response(
        JSON.stringify({
          success: true,
          obligations_extracted: obligations.length,
          obligations: storedObligations,
          riskScore: analysis.riskScore,
          flaggedRisks: analysis.flaggedRisks,
          suggestions: analysis.suggestions,
          analysis: {
            riskScore: analysis.riskScore,
            flaggedRisks: analysis.flaggedRisks,
            suggestions: analysis.suggestions,
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("Analysis failed:", err);
      return new Response(
        JSON.stringify({
          error: true,
          message: err instanceof Error ? err.message : "Analysis failed",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};

interface MouAnalysisInput {
  title?: string;
  description?: string;
  governing_law?: string;
  ip_terms?: string;
  renewal_terms?: string;
  termination_clause?: string;
  binding_metadata?: Record<string, boolean>;
  mou_id?: string;
  party_id?: string;
  agreement_type?: string;
  party_names?: string[];
  start_date?: string;
  end_date?: string;
  business_objective?: string;
  confidentiality?: boolean;
  confidentiality_duration?: string;
  dispute_resolution?: string;
  non_compete?: boolean;
  non_solicitation?: boolean;
  sla_metrics?: string;
  payment_terms?: string;
  equity_split?: string;
  capital_contributions?: string;
  governance_structure?: string;
  profit_sharing?: string;
  decision_making?: string;
  delivery_terms?: string;
  quality_standards?: string;
  volume_commitments?: string;
}

// Required fields per agreement type
const REQUIRED_FIELDS_BY_TYPE: Record<string, string[]> = {
  NDA: ["description", "governing_law", "confidentiality_duration"],
  "Service Agreement": [
    "description",
    "governing_law",
    "payment_terms",
    "sla_metrics",
  ],
  "Joint Venture": [
    "description",
    "governing_law",
    "equity_split",
    "capital_contributions",
  ],
  "Supply Agreement": [
    "description",
    "governing_law",
    "delivery_terms",
    "quality_standards",
  ],
  "Partnership Agreement": [
    "description",
    "governing_law",
    "profit_sharing",
    "decision_making",
  ],
  Other: ["description", "governing_law"],
};

// Recommended clauses by agreement type
const RECOMMENDED_CLAUSES: Record<string, string[]> = {
  NDA: ["confidentiality_duration", "non_compete", "ip_terms"],
  "Service Agreement": ["renewal_terms", "sla_metrics", "payment_terms"],
  "Joint Venture": [
    "governance_structure",
    "ip_terms",
    "renewal_terms",
  ],
  "Supply Agreement": ["volume_commitments", "quality_standards"],
  "Partnership Agreement": ["renewal_terms", "dispute_resolution"],
  Other: ["termination_clause"],
};

export function buildLocalComplianceAnalysis(data: MouAnalysisInput) {
  const flaggedRisks: FlaggedRisk[] = [];
  const suggestions: Record<string, string> = {};
  let score = 10;

  // Helper: add a risk
  const addRisk = (
    field: string,
    severity: "LOW" | "MEDIUM" | "HIGH",
    message: string,
    option: string,
  ) => {
    flaggedRisks.push({ field, severity, message, option });
    if (severity === "HIGH") score += 20;
    else if (severity === "MEDIUM") score += 10;
    else score += 5;
  };

  // Helper: check if text exists
  const has = (v: string | undefined) => Boolean(v && v.trim().length > 0);

  // ====================================================================
  // 1. MISSING FIELDS BY AGREEMENT TYPE
  // ====================================================================
  const requiredFields =
    REQUIRED_FIELDS_BY_TYPE[data.agreement_type || "Other"] ||
    REQUIRED_FIELDS_BY_TYPE.Other;
  for (const field of requiredFields) {
    const value = (data as Record<string, unknown>)[field];
    if (!value || (typeof value === "string" && !value.trim())) {
      addRisk(
        field,
        "HIGH",
        `Required field for ${
          data.agreement_type || "this agreement type"
        } is missing.`,
        `Add a ${field.replace(/_/g, " ")} clause to complete the agreement.`,
      );
    }
  }

  // ====================================================================
  // 2. RECOMMENDED CLAUSES (not required but good practice)
  // ====================================================================
  const recommended = RECOMMENDED_CLAUSES[data.agreement_type || "Other"] || [];
  for (const field of recommended) {
    const value = (data as Record<string, unknown>)[field];
    if (!value || (typeof value === "string" && !value.trim())) {
      addRisk(
        field,
        "LOW",
        `Consider adding ${
          field.replace(/_/g, " ")
        } for a more complete agreement.`,
        `Add a ${field.replace(/_/g, " ")} clause.`,
      );
    }
  }

  // ====================================================================
  // 3. DATE LOGIC VALIDATION
  // ====================================================================
  if (data.start_date && data.end_date) {
    const start = new Date(data.start_date);
    const end = new Date(data.end_date);
    const now = new Date();
    now.setHours(0, 0, 0, 0);

    if (start < now) {
      addRisk(
        "start_date",
        "MEDIUM",
        "Start date is in the past. Ensure this is intentional.",
        "Update the start date to today or a future date.",
      );
    }

    if (end <= start) {
      addRisk(
        "end_date",
        "HIGH",
        "End date must be after the start date.",
        "Set the end date to a date after the start date.",
      );
    }

    const durationDays = (end.getTime() - start.getTime()) /
      (1000 * 60 * 60 * 24);
    if (durationDays < 30) {
      addRisk(
        "end_date",
        "LOW",
        `Agreement duration is only ${
          Math.round(durationDays)
        } days. Consider if this is sufficient.`,
        "Extend the agreement duration if a longer term is needed.",
      );
    }
    if (durationDays > 365 * 5) {
      addRisk(
        "end_date",
        "LOW",
        `Agreement duration is ${
          Math.round(durationDays / 365)
        } years. Consider adding renewal terms.`,
        "Add renewal terms to define how the agreement can be extended.",
      );
    }
  } else if (!data.start_date) {
    addRisk(
      "start_date",
      "HIGH",
      "Start date is required.",
      "Set a start date.",
    );
  } else if (!data.end_date) {
    addRisk("end_date", "HIGH", "End date is required.", "Set an end date.");
  }

  // ====================================================================
  // 4. MISSING STANDARD CLAUSES
  // ====================================================================
  if (!data.dispute_resolution) {
    addRisk(
      "dispute_resolution",
      "HIGH",
      "No dispute resolution mechanism defined. Disputes may end up in court.",
      "Add a dispute resolution clause (e.g., mediation, arbitration, or litigation).",
    );
  }

  if (!has(data.termination_clause)) {
    addRisk(
      "termination_clause",
      "HIGH",
      "No termination clause defined. Parties have no clear exit path.",
      "Add a termination clause defining notice periods and exit conditions.",
    );
  }

  if (!has(data.governing_law)) {
    addRisk(
      "governing_law",
      "HIGH",
      "No governing law or jurisdiction defined.",
      "Define the governing law and jurisdiction (e.g., Laws of Kenya).",
    );
  } else if (!data.binding_metadata?.governing_law) {
    addRisk(
      "governing_law",
      "MEDIUM",
      "Governing law is defined but not flagged as binding. It should usually be binding.",
      "Toggle 'Governing Law' to BINDING.",
    );
  }

  // ====================================================================
  // 5. KENYA-SPECIFIC LEGAL CHECKS
  // ====================================================================
  const governingLaw = (data.governing_law || "").toLowerCase();
  const isKenyaLaw = governingLaw.includes("kenya") ||
    governingLaw.includes("nairobi") ||
    governingLaw.includes("companies act") ||
    governingLaw.includes("data protection");

  if (isKenyaLaw || !data.governing_law) {
    // Check for Data Protection Act compliance (if handling personal data)
    const allText = [
      data.description,
      data.ip_terms,
      data.termination_clause,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const handlesPersonalData = allText.includes("personal data") ||
      allText.includes("personally identifiable") ||
      allText.includes("pii") ||
      allText.includes("customer data") ||
      allText.includes("user data") ||
      allText.includes("employee data");

    if (handlesPersonalData) {
      addRisk(
        "description",
        "MEDIUM",
        "Agreement mentions personal data. Kenya's Data Protection Act (2019) requires specific clauses for data processing, storage, and transfer.",
        "Add a data protection clause addressing consent, purpose limitation, data subject rights, and cross-border transfer restrictions.",
      );
    }

    // Check for Stamp Duty Act compliance
    if (
      data.agreement_type === "Partnership Agreement" ||
      data.agreement_type === "Joint Venture"
    ) {
      addRisk(
        "governing_law",
        "LOW",
        "Partnership/Joint Venture agreements may attract stamp duty under the Stamp Duty Act. Verify stamp duty requirements.",
        "Consult with a legal advisor regarding stamp duty obligations.",
      );
    }
  }

  // ====================================================================
  // 6. PARTY BALANCE CHECK
  // ====================================================================
  if (data.party_names && data.party_names.length >= 2) {
    const validParties = data.party_names.filter((p) => p && p.trim());
    if (validParties.length < 2) {
      addRisk(
        "party_names",
        "HIGH",
        "At least two parties are required for an MOU.",
        "Add at least two party names.",
      );
    }

    // Check for one-sided binding (all binding on one side)
    const bindingFields = Object.entries(data.binding_metadata || {})
      .filter(([, v]) => v === true)
      .map(([k]) => k);

    if (bindingFields.length > 0 && validParties.length === 2) {
      // Simple heuristic: if all binding fields are on "description" or "ip_terms"
      // and there's no "payment" or "delivery" binding, it may be one-sided
      const hasPaymentBinding = bindingFields.some(
        (f) =>
          f.includes("payment") || f.includes("delivery") || f.includes("sla"),
      );
      if (!hasPaymentBinding && bindingFields.length >= 2) {
        addRisk(
          "binding_metadata",
          "LOW",
          "Binding obligations appear one-sided. Consider ensuring both parties have binding commitments.",
          "Review binding fields to ensure balanced obligations.",
        );
      }
    }
  }

  // ====================================================================
  // 7. CONFLICTING TERMS CHECK
  // ====================================================================
  const allFields = [
    "description",
    "ip_terms",
    "renewal_terms",
    "termination_clause",
  ];

  for (const field of allFields) {
    const text = (data as Record<string, unknown>)[field] as
      | string
      | undefined;
    if (!text) continue;

    const isBinding = data.binding_metadata?.[field] === true;

    // Check for binding words in non-binding sections
    const bindingWords = [
      "shall",
      "must",
      "agree to",
      "guarantee",
      "indemnify",
      "liability",
      "breach",
      "payment",
      "exclusivity",
    ];
    const foundBinding = bindingWords.filter((w) =>
      new RegExp(`\\b${w}\\b`, "i").test(text)
    );

    if (foundBinding.length > 0 && !isBinding) {
      addRisk(
        field,
        foundBinding.length > 2 ? "HIGH" : "MEDIUM",
        `Section contains contract-like verbs: ${
          foundBinding.map((w) => `"${w}"`).join(", ")
        }. This may unintentionally make this non-binding section legally enforceable.`,
        `Mark this section as BINDING, or rewrite using intent-based words like "intend to" instead of "${
          foundBinding[0]
        }".`,
      );
    }

    // Check for vague language
    const vagueWords = [
      "as soon as possible",
      "promptly",
      "reasonable",
      "mutually agreeable",
      "to be determined",
      "tbd",
    ];
    const foundVague = vagueWords.filter((w) =>
      new RegExp(`\\b${w}\\b`, "i").test(text)
    );

    if (foundVague.length > 0) {
      addRisk(
        field,
        "LOW",
        `Section contains vague language: ${
          foundVague.map((w) => `"${w}"`).join(", ")
        }. This can lead to disputes.`,
        "Replace vague terms with specific metrics, dates, or defined processes.",
      );
    }

    // Check for unilateral language
    const unilateralWords = [
      "reserves the right",
      "sole discretion",
      "unilaterally",
    ];
    const foundUnilateral = unilateralWords.filter((w) =>
      new RegExp(`\\b${w}\\b`, "i").test(text)
    );

    if (foundUnilateral.length > 0) {
      addRisk(
        field,
        "MEDIUM",
        `Section contains unilateral language: ${
          foundUnilateral.map((w) => `"${w}"`).join(", ")
        }.`,
        "Ensure unilateral rights are balanced or explicitly agreed upon.",
      );
    }

    // Check for contradiction: text says "non-binding" but has binding words
    const saysNonBinding =
      /\b(non[- ]?binding|not binding|no legal effect|no enforceable)\b/i.test(
        text,
      );
    if (saysNonBinding && foundBinding.length > 0) {
      addRisk(
        field,
        "HIGH",
        `Section explicitly says "non-binding" but contains binding language: ${
          foundBinding.map((w) => `"${w}"`).join(", ")
        }. This is a contradiction.`,
        "Either remove the binding words or remove the non-binding disclaimer.",
      );
    }
  }

  // ====================================================================
  // 8. TYPE-SPECIFIC CHECKS
  // ====================================================================
  if (data.agreement_type === "NDA") {
    if (!data.confidentiality_duration) {
      addRisk(
        "confidentiality_duration",
        "MEDIUM",
        "NDA without a confidentiality duration. Indefinite NDAs may be unenforceable.",
        "Set a confidentiality duration (e.g., 2-5 years).",
      );
    }
  }

  if (data.agreement_type === "Service Agreement") {
    if (!data.sla_metrics) {
      addRisk(
        "sla_metrics",
        "MEDIUM",
        "SLA agreement without defined service level metrics.",
        "Define measurable service level targets (uptime, response time, etc.).",
      );
    }
    if (!data.payment_terms) {
      addRisk(
        "payment_terms",
        "MEDIUM",
        "Service agreement without payment terms.",
        "Define payment terms (Net 30, monthly retainer, etc.).",
      );
    }
  }

  if (data.agreement_type === "Joint Venture") {
    if (!data.equity_split) {
      addRisk(
        "equity_split",
        "MEDIUM",
        "Joint venture without equity split defined.",
        "Define how ownership is divided between parties.",
      );
    }
    if (!data.governance_structure) {
      addRisk(
        "governance_structure",
        "LOW",
        "Joint venture without governance structure.",
        "Define how decisions will be made (committee, majority vote, etc.).",
      );
    }
  }

  if (data.agreement_type === "Supply Agreement") {
    if (!data.delivery_terms) {
      addRisk(
        "delivery_terms",
        "MEDIUM",
        "Supply agreement without delivery terms.",
        "Define delivery terms (FOB, CIF, DAP, etc.).",
      );
    }
    if (!data.quality_standards) {
      addRisk(
        "quality_standards",
        "LOW",
        "Supply agreement without quality standards.",
        "Define quality requirements and inspection procedures.",
      );
    }
  }

  if (data.agreement_type === "Partnership Agreement") {
    if (!data.profit_sharing) {
      addRisk(
        "profit_sharing",
        "MEDIUM",
        "Partnership without profit sharing terms.",
        "Define how profits and losses are distributed.",
      );
    }
    if (!data.decision_making) {
      addRisk(
        "decision_making",
        "LOW",
        "Partnership without decision-making process.",
        "Define how decisions are made (unanimous, majority, managing partner).",
      );
    }
  }

  // ====================================================================
  // 9. CONFIDENTIALITY CHECK
  // ====================================================================
  if (data.confidentiality && !data.confidentiality_duration) {
    addRisk(
      "confidentiality_duration",
      "LOW",
      "Confidentiality is enabled but no duration is set.",
      "Set a confidentiality duration to define how long obligations last.",
    );
  }

  // Cap the score
  score = Math.min(score, 100);

  // Generate suggestions
  suggestions.description =
    data.description && !data.binding_metadata?.description
      ? "Consider adding: 'The parties agree that this section represents a statement of mutual intent and is non-binding.'"
      : "The strategic overview looks clear. Keep it concise and aligned with the intended non-binding posture.";
  suggestions.ip_terms = data.ip_terms && !data.binding_metadata?.ip_terms
    ? "Rewrite as: 'The parties intend to establish a mutually agreeable IP allocation policy...' rather than using mandatory verbs."
    : "IP terms are not yet defined. Add a short clause describing ownership and handling expectations.";
  suggestions.governing_law =
    data.governing_law && !data.binding_metadata?.governing_law
      ? "Toggle to BINDING so that dispute resolution terms are legally enforceable."
      : "Specify a governing law or jurisdiction so the protocol can be enforced consistently.";
  suggestions.termination_clause = has(data.termination_clause)
    ? "Termination clause looks good. Ensure it specifies notice periods and exit conditions."
    : "Add a termination clause to define how parties can exit the agreement.";
  suggestions.dispute_resolution = has(data.dispute_resolution)
    ? "Dispute resolution is defined. Consider specifying the arbitration body or mediation process."
    : "Add a dispute resolution clause (mediation, arbitration, or litigation).";

  return { riskScore: score, flaggedRisks, suggestions };
}

interface ExtractedObligation {
  title: string;
  description: string;
  type: string; // "payment", "delivery", "reporting", "compliance", etc.
  responsible_party_id?: string;
  due_date: string; // ISO 8601 date
  due_date_type?: "fixed" | "relative" | "recurring";
  recurring_pattern?: string;
  confidence_score: number; // 0.00 - 1.00
  reminder_days_before?: number;
  source_field?: string; // Which section this came from
}

interface FlaggedRisk {
  field: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  message: string;
  option: string;
}

// ============================================================================
// PHASE 3: OBLIGATION EXTRACTION FUNCTIONS
// ============================================================================

import { askGeminiJSON } from "../../../engine/llm.ts";

async function extractObligationsWithGemini(
  data: MouAnalysisInput,
): Promise<ExtractedObligation[]> {
  const prompt = `
You are an expert contract analyzer specialized in extracting obligations from legal agreements.

Extract ALL obligations from the following Memorandum of Understanding. For each obligation, identify:
1. The party responsible
2. What they must do (title)
3. Detailed description
4. The type (payment, delivery, reporting, compliance, performance, notification, etc.)
5. When it's due (extract specific date or relative timeframe)
6. Whether it recurs (monthly, quarterly, annually, etc.)

Here is the MOU data:
Title: ${data.title}
Description: ${data.description || ""}
IP Terms: ${data.ip_terms || ""}
Renewal Terms: ${data.renewal_terms || ""}
Termination Clause: ${data.termination_clause || ""}
Governing Law: ${data.governing_law || ""}

Return ONLY a valid JSON array of obligations. Do not include markdown formatting or backticks.
Schema for each obligation:
{
  "title": string,
  "description": string,
  "type": string,
  "due_date": string,
  "due_date_type": string,
  "recurring_pattern": string | null,
  "confidence_score": number,
  "reminder_days_before": number
}
`;

  // Use centralized askGeminiJSON which handles retries and fallbacks
  const fallback: ExtractedObligation[] = [];
  try {
    const result = await askGeminiJSON<ExtractedObligation[]>(prompt, fallback);
    if (!Array.isArray(result)) return fallback;

    // Basic validation & normalization
    const normalized = result.map((r) => {
      const dueDateRaw = r.due_date || null;
      let dueDateStr = null;
      if (dueDateRaw) {
        const parsed = Date.parse(String(dueDateRaw));
        if (!Number.isNaN(parsed)) {
          dueDateStr = new Date(parsed).toISOString().split("T")[0];
        }
      }
      return {
        title: String(r.title || "Untitled Obligation").trim(),
        description: String(r.description || "").trim(),
        type: String(r.type || "other").toLowerCase(),
        responsible_party_id: r.responsible_party_id,
        due_date: dueDateStr || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          .toISOString()
          .split("T")[0],
        due_date_type: r.due_date_type || (dueDateStr ? "fixed" : "relative"),
        recurring_pattern: r.recurring_pattern || null,
        confidence_score: typeof r.confidence_score === "number"
          ? r.confidence_score
          : 0.5,
        reminder_days_before: r.reminder_days_before ?? 7,
        source_field: r.source_field || undefined,
      } as ExtractedObligation;
    });

    return normalized;
  } catch (e) {
    console.warn("[Analyze] AI extraction failed, using fallback", e);
    return fallback;
  }
}

async function extractObligationsWithOllama(
  data: MouAnalysisInput,
): Promise<ExtractedObligation[]> {
  const prompt = `
You are an expert contract analyzer specialized in extracting obligations from legal agreements.

Extract ALL obligations from the following Memorandum of Understanding. For each obligation, identify:
1. The party responsible
2. What they must do (title)
3. Detailed description
4. The type (payment, delivery, reporting, compliance, performance, notification, etc.)
5. When it's due (extract specific date or relative timeframe)
6. Whether it recurs (monthly, quarterly, annually, etc.)

Here is the MOU data:
Title: ${data.title}
Description: ${data.description || ""}
IP Terms: ${data.ip_terms || ""}
Renewal Terms: ${data.renewal_terms || ""}
Termination Clause: ${data.termination_clause || ""}
Governing Law: ${data.governing_law || ""}

Return ONLY a valid JSON array of obligations. Do not include markdown formatting or backticks.
Schema for each obligation:
{
  "title": string (short name of the obligation),
  "description": string (full description of what must be done),
  "type": string (one of: payment, delivery, reporting, compliance, performance, notification, insurance, audit, confidentiality, maintenance, training, support, other),
  "due_date": string (ISO 8601 date like "2026-12-31", or a relative date like "30 days after signing"),
  "due_date_type": string ("fixed" for specific dates, "relative" for relative dates, "recurring"),
  "recurring_pattern": string or null ("monthly", "quarterly", "annually", "weekly", null if not recurring),
  "confidence_score": number (0.0 to 1.0, how confident you are in this extraction),
  "reminder_days_before": number (suggested days before due date to remind, default 7)
}
`;

  const url = `${OLLAMA_URL}/api/generate`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt: prompt,
      stream: false,
      format: "json",
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama API returned status ${response.status}`);
  }

  const json = await response.json();
  let rawText = json.response;
  if (!rawText) throw new Error("Empty response from Ollama API");

  rawText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
  const parsed = JSON.parse(rawText);
  return Array.isArray(parsed) ? parsed : [];
}

function extractObligationsLocally(
  data: MouAnalysisInput,
): ExtractedObligation[] {
  const obligations: ExtractedObligation[] = [];

  // Pattern: Look for obligation keywords
  const obligationKeywords = {
    payment: [
      "pay",
      "payment",
      "invoice",
      "fee",
      "amount",
      "cost",
      "charge",
      "bill",
    ],
    delivery: ["deliver", "delivery", "ship", "provide", "furnish", "supply"],
    reporting: ["report", "reporting", "submit", "provide", "notify", "notice"],
    compliance: [
      "comply",
      "compliance",
      "adhere",
      "follow",
      "maintain",
      "ensure",
    ],
    performance: ["perform", "performance", "execute", "accomplish", "deliver"],
    confidentiality: [
      "confidential",
      "confidentiality",
      "secret",
      "proprietary",
    ],
    insurance: ["insurance", "insure", "coverage", "policy"],
    training: ["train", "training", "educate", "instruction"],
    audit: ["audit", "audit", "review", "inspect", "examination"],
  };

  const scanField = (
    text: string | undefined,
    fieldName: string,
  ) => {
    if (!text) return;

    for (const [type, keywords] of Object.entries(obligationKeywords)) {
      const regex = new RegExp(`\\b(${keywords.join("|")})\\b`, "gi");
      const matches = text.match(regex);
      if (matches && matches.length > 0) {
        obligations.push({
          title: `${
            type.charAt(0).toUpperCase() + type.slice(1)
          } Obligation (from ${fieldName})`,
          description: text.substring(0, 200),
          type: type,
          due_date: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000)
            .toISOString()
            .split("T")[0],
          due_date_type: "relative",
          confidence_score: 0.6,
          reminder_days_before: 14,
          source_field: fieldName,
        });
        break; // Only one type per field scan
      }
    }
  };

  // Scan all fields
  scanField(data.description, "description");
  scanField(data.ip_terms, "ip_terms");
  scanField(data.renewal_terms, "renewal_terms");
  scanField(data.termination_clause, "termination_clause");

  // Always add generic MOU obligations
  if (data.title) {
    obligations.push({
      title: "Review and Execute MOU",
      description:
        `Both parties agree to review and execute the ${data.title} Memorandum of Understanding.`,
      type: "performance",
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0],
      due_date_type: "fixed",
      confidence_score: 0.95,
      reminder_days_before: 7,
    });
  }

  return obligations;
}
function analyzeLocally(data: MouAnalysisInput) {
  const flaggedRisks: FlaggedRisk[] = [];
  const suggestions: Record<string, string> = {};
  let score = 10; // base risk score

  const checkBindingWords = (text: string | undefined, fieldName: string) => {
    if (!text) return;
    const words = [
      "shall",
      "must",
      "agree to",
      "guarantee",
      "indemnify",
      "liability",
      "breach",
      "payment",
      "exclusivity",
    ];
    const found = words.filter((w) => new RegExp(`\\b${w}\\b`, "i").test(text));
    const isBinding = data.binding_metadata?.[fieldName] === true;

    // Risk if contract-like words are found in a non-binding section
    if (found.length > 0 && !isBinding) {
      score += found.length * 10;
      flaggedRisks.push({
        field: fieldName,
        severity: found.length > 2 ? "HIGH" : "MEDIUM",
        message: `Section contains contract-like verbs: ${
          found.map((w) => `"${w}"`).join(", ")
        }. This may unintentionally make this non-binding section legally enforceable.`,
        option:
          `Mark this section as BINDING, or rewrite using intent-based words like "intend to", "plan to", "aim to" instead of "${
            found[0]
          }".`,
      });
    }
  };

  const checkVagueness = (text: string | undefined, fieldName: string) => {
    if (!text) return;
    const vagueWords = [
      "as soon as possible",
      "promptly",
      "reasonable",
      "mutually agreeable",
      "to be determined",
      "tbd",
    ];
    const found = vagueWords.filter((w) =>
      new RegExp(`\\b${w}\\b`, "i").test(text)
    );
    if (found.length > 0) {
      score += found.length * 5;
      flaggedRisks.push({
        field: fieldName,
        severity: "LOW",
        message: `Section contains vague language: ${
          found.map((w) => `"${w}"`).join(", ")
        }. This can lead to disputes.`,
        option:
          `Replace vague terms with specific metrics, dates, or defined processes.`,
      });
    }
  };

  const checkUnilateral = (text: string | undefined, fieldName: string) => {
    if (!text) return;
    const unilateralWords = [
      "reserves the right",
      "sole discretion",
      "unilaterally",
    ];
    const found = unilateralWords.filter((w) =>
      new RegExp(`\\b${w}\\b`, "i").test(text)
    );
    if (found.length > 0) {
      score += 15;
      flaggedRisks.push({
        field: fieldName,
        severity: "MEDIUM",
        message: `Section contains unilateral language: ${
          found.map((w) => `"${w}"`).join(", ")
        }.`,
        option:
          `Ensure unilateral rights are balanced or explicitly agreed upon.`,
      });
    }
  };

  checkBindingWords(data.description, "description");
  checkBindingWords(data.ip_terms, "ip_terms");
  checkBindingWords(data.renewal_terms, "renewal_terms");
  checkBindingWords(data.termination_clause, "termination_clause");

  checkVagueness(data.description, "description");
  checkVagueness(data.ip_terms, "ip_terms");
  checkVagueness(data.renewal_terms, "renewal_terms");
  checkVagueness(data.termination_clause, "termination_clause");

  checkUnilateral(data.description, "description");
  checkUnilateral(data.ip_terms, "ip_terms");
  checkUnilateral(data.renewal_terms, "renewal_terms");
  checkUnilateral(data.termination_clause, "termination_clause");

  // Specific check for governing law
  if (data.governing_law && !data.binding_metadata?.governing_law) {
    score += 15;
    flaggedRisks.push({
      field: "governing_law",
      severity: "MEDIUM",
      message:
        "Governing law is defined but not flagged as binding. Governing law sections should usually be binding.",
      option: "Toggle 'Governing Law' to BINDING in the parameters.",
    });
  } else if (!data.governing_law) {
    score += 20;
    flaggedRisks.push({
      field: "governing_law",
      severity: "HIGH",
      message: "No governing law or jurisdiction is defined.",
      option:
        "Define the governing law and jurisdiction to resolve potential disputes.",
    });
  }

  if (!data.termination_clause) {
    score += 20;
    flaggedRisks.push({
      field: "termination_clause",
      severity: "HIGH",
      message: "No termination clause is defined.",
      option:
        "Add a termination clause to define how parties can exit the agreement.",
    });
  }

  score = Math.min(score, 100);

  // Generate suggestions
  if (data.description && !data.binding_metadata?.description) {
    suggestions.description =
      "Consider adding: 'The parties agree that this section represents a statement of mutual intent and is non-binding.'";
  }
  if (data.ip_terms && !data.binding_metadata?.ip_terms) {
    suggestions.ip_terms =
      "Rewrite as: 'The parties intend to establish a mutually agreeable IP allocation policy...' rather than using mandatory verbs.";
  }
  if (data.governing_law && !data.binding_metadata?.governing_law) {
    suggestions.governing_law =
      "Toggle to BINDING so that dispute resolution terms are legally enforceable.";
  }

  return {
    riskScore: score,
    flaggedRisks,
    suggestions,
  };
}

import { getLegalContextForJurisdiction } from "../../../engine/tools/legal_context.ts";

async function analyzeWithGemini(data: MouAnalysisInput) {
  const legalContext = await getLegalContextForJurisdiction(
    data.governing_law,
    `${data.description || ""} ${data.ip_terms || ""} ${
      data.termination_clause || ""
    }`,
  );

  const prompt = `
You are an expert corporate counsel and legal playbook auditor. Analyze this Memorandum of Understanding (MOU) draft for legal risks, with a specific focus on "accidental enforceability" (e.g., whether non-binding sections use words like "shall" or "agree" that make them look like binding contracts, or whether binding sections lack proper definitions).

Base your analysis strictly on the following legal statutes:
${legalContext}

Here is the MOU data:
Title: ${data.title}
Description: ${data.description || ""}
Governing Law: ${data.governing_law || ""}
IP Terms: ${data.ip_terms || ""}
Renewal Terms: ${data.renewal_terms || ""}
Termination Clause: ${data.termination_clause || ""}
Binding Clauses Metadata: ${JSON.stringify(data.binding_metadata || {})}

Return a JSON object ONLY, with no markdown formatting, no backticks, and no extra text. The JSON object must match this schema:
{
  "riskScore": number (0 to 100, where 100 is high risk),
  "flaggedRisks": [
    {
      "field": string (e.g. "ip_terms", "description", etc.),
      "severity": "LOW" | "MEDIUM" | "HIGH",
      "message": string (the explanation of the risk),
      "option": string (how to fix it, e.g. toggling binding, rewriting),
      "cited_law": string (Name of the specific Article or Section cited, if applicable)
    }
  ],
  "suggestions": {
    "description": string (suggested replacement text or additions),
    "ip_terms": string,
    "governing_law": string,
    "renewal_terms": string,
    "termination_clause": string
  }
}
`;

  try {
    const fallback = {
      riskScore: 0,
      flaggedRisks: [] as FlaggedRisk[],
      suggestions: {},
    };
    const raw = await askGeminiJSON<typeof fallback>(prompt, fallback);
    // If we got the fallback shape directly, return it
    return raw;
  } catch (e) {
    console.warn(
      "[Analyze] AI legal analysis failed, falling back to local analysis",
      e,
    );
    return analyzeLocally(data);
  }
}

async function analyzeWithOllama(data: MouAnalysisInput) {
  const legalContext = await getLegalContextForJurisdiction(
    data.governing_law,
    `${data.description || ""} ${data.ip_terms || ""} ${
      data.termination_clause || ""
    }`,
  );

  const prompt = `
You are an expert corporate counsel and legal playbook auditor. Analyze this Memorandum of Understanding (MOU) draft for legal risks, with a specific focus on "accidental enforceability" (e.g., whether non-binding sections use words like "shall" or "agree" that make them look like binding contracts, or whether binding sections lack proper definitions).

Base your analysis strictly on the following legal statutes:
${legalContext}

Here is the MOU data:
Title: ${data.title}
Description: ${data.description || ""}
Governing Law: ${data.governing_law || ""}
IP Terms: ${data.ip_terms || ""}
Renewal Terms: ${data.renewal_terms || ""}
Termination Clause: ${data.termination_clause || ""}
Binding Clauses Metadata: ${JSON.stringify(data.binding_metadata || {})}

Return a JSON object ONLY, with no markdown formatting, no backticks, and no extra text. The JSON object must match this schema:
{
  "riskScore": number (0 to 100, where 100 is high risk),
  "flaggedRisks": [
    {
      "field": string (e.g. "ip_terms", "description", etc.),
      "severity": "LOW" | "MEDIUM" | "HIGH",
      "message": string (the explanation of the risk),
      "option": string (how to fix it, e.g. toggling binding, rewriting),
      "cited_law": string (Name of the specific Article or Section cited, if applicable)
    }
  ],
  "suggestions": {
    "description": string (suggested replacement text or additions),
    "ip_terms": string,
    "governing_law": string,
    "renewal_terms": string,
    "termination_clause": string
  }
}
`;

  const url = `${OLLAMA_URL}/api/generate`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      prompt: prompt,
      stream: false,
      format: "json",
    }),
  });

  if (!response.ok) {
    throw new Error(`Ollama API returned status ${response.status}`);
  }

  const json = await response.json();
  let rawText = json.response;
  if (!rawText) throw new Error("Empty response from Ollama API");

  rawText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
  return JSON.parse(rawText);
}
