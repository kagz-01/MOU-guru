// routes/api/mou/analyze.ts
// Phase 3: AI Obligation Extraction & Risk Analysis
import { Handlers } from "$fresh/server.ts";
import * as obligationModel from "../../../../database/models/obligation.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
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
        if (GEMINI_API_KEY) {
          console.log("🤖 Running Gemini AI Obligation Extraction...");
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
        if (GEMINI_API_KEY) {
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
}

export function buildLocalComplianceAnalysis(data: MouAnalysisInput) {
  const flaggedRisks: FlaggedRisk[] = [];
  const suggestions: Record<string, string> = {};
  let score = 10;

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

    if (found.length > 0 && !isBinding) {
      score += found.length * 10;
      flaggedRisks.push({
        field: fieldName,
        severity: found.length > 2 ? "HIGH" : "MEDIUM",
        message: `Section contains contract-like verbs: ${
          found.map((w) => `"${w}"`).join(", ")
        }. This may unintentionally make this non-binding section legally enforceable.`,
        option:
          `Mark this section as BINDING, or rewrite using intent-based words like "intend to" or "plan to" instead of "${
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
          "Replace vague terms with specific metrics, dates, or defined processes.",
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
          "Ensure unilateral rights are balanced or explicitly agreed upon.",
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
    console.warn("[Analyze] Gemini extraction failed, using fallback", e);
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
      "[Analyze] Gemini legal analysis failed, falling back to local analysis",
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
