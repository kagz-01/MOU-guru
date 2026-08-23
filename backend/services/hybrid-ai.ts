import { type MOU } from "../../database/models/mou.ts";

// ─── Cross-Protocol Thematic Synthesis ───────────────────────────────────────

export type ThematicInsight = {
  title: string;
  description: string;
  severity: "info" | "warning" | "critical";
  affected_count?: number;
};

export type SynthesisReport = {
  executive_summary: string;
  dominant_themes: string[];
  legal_exposures: ThematicInsight[];
  strategic_recommendations: ThematicInsight[];
  network_health_score: number; // 0-100
  generated_at: string;
  mous_analysed: number;
  provider: "gemini" | "local";
};

/**
 * Analyses the entire active MOU network and synthesises cross-protocol
 * thematic trends, legal exposures, and strategic recommendations.
 * Runs exclusively through Gemini for its large context window.
 */
export async function generateThematicSynthesis(
  mous: MOU[],
): Promise<SynthesisReport> {
  if (mous.length === 0) {
    return {
      executive_summary: "No active MOUs found in the network to analyse.",
      dominant_themes: [],
      legal_exposures: [],
      strategic_recommendations: [],
      network_health_score: 100,
      generated_at: new Date().toISOString(),
      mous_analysed: 0,
      provider: "local",
    };
  }

  // Try Gemini for its large context window; fallback gracefully
  if (GEMINI_API_KEY) {
    try {
      return await synthesiseWithGemini(mous);
    } catch (err) {
      console.error(
        "[Synthesis] Gemini synthesis failed, using local fallback:",
        err,
      );
    }
  }

  return buildLocalSynthesis(mous);
}

async function synthesiseWithGemini(
  mous: MOU[],
): Promise<SynthesisReport> {
  const mouSummaries = mous.map((m, i) =>
    `MOU ${i + 1}: "${m.title}" | Status: ${m.status} | Governing Law: ${
      m.governing_law || "N/A"
    } | Confidentiality: ${m.confidentiality_level} | Description: ${
      (m.description || "").slice(0, 300)
    } | Renewal Terms: ${m.renewal_terms || "None"} | Termination: ${
      m.termination_clause || "None"
    } | Has IP Terms: ${Boolean(m.ip_terms)}`
  ).join("\n\n");

  const prompt =
    `You are a senior legal strategist and AI analyst for an organisation managing Memoranda of Understanding (MOUs) in Kenya.

Analyse the following ${mous.length} active MOU(s) from the network database and return a JSON strategic synthesis report.

ACTIVE MOU NETWORK DATA:
${mouSummaries}

RETURN ONLY valid JSON with this exact structure (no markdown, no code fences):
{
  "executive_summary": "A 3-5 sentence C-suite ready overview of the network's collaborative posture and key risks.",
  "dominant_themes": ["theme 1", "theme 2", "theme 3"],
  "legal_exposures": [
    {
      "title": "Short exposure title",
      "description": "Detailed explanation of the legal risk",
      "severity": "info|warning|critical",
      "affected_count": 0
    }
  ],
  "strategic_recommendations": [
    {
      "title": "Short recommendation title",
      "description": "Actionable recommendation for leadership",
      "severity": "info|warning|critical"
    }
  ],
  "network_health_score": 75
}

Be specific about Kenyan legal context (Kenya Data Protection Act, Contract Act, institutional policies). Focus on practical, actionable insights.`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          responseMimeType: "application/json",
          temperature: 0.3,
        },
      }),
    },
  );

  if (!response.ok) throw new Error(`Gemini returned ${response.status}`);

  const json = await response.json();
  const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error("Empty Gemini response");

  const parsed = JSON.parse(String(rawText).replace(/```json|```/g, "").trim());

  return {
    ...parsed,
    generated_at: new Date().toISOString(),
    mous_analysed: mous.length,
    provider: "gemini",
  };
}

function buildLocalSynthesis(
  mous: MOU[],
): SynthesisReport {
  const exposures: ThematicInsight[] = [];
  const recommendations: ThematicInsight[] = [];

  const withoutTermination = mous.filter((m) => !m.termination_clause).length;
  const withoutRenewal = mous.filter((m) => !m.renewal_terms).length;
  const foreignLaw =
    mous.filter((m) =>
      m.governing_law && !m.governing_law.toLowerCase().includes("kenya")
    ).length;
  const confidential =
    mous.filter((m) =>
      m.confidentiality_level === "confidential" ||
      m.confidentiality_level === "secret"
    ).length;

  if (withoutTermination > 0) {
    exposures.push({
      title: "MOUs Missing Termination Clauses",
      description:
        `${withoutTermination} active MOU(s) have no defined termination clause, creating open-ended obligations.`,
      severity: "warning",
      affected_count: withoutTermination,
    });
  }
  if (withoutRenewal > 0) {
    exposures.push({
      title: "No Renewal Path Defined",
      description:
        `${withoutRenewal} MOU(s) will expire with no automatic or manual renewal clause.`,
      severity: "info",
      affected_count: withoutRenewal,
    });
  }
  if (foreignLaw > 0) {
    exposures.push({
      title: "Foreign Governing Law Exposure",
      description:
        `${foreignLaw} MOU(s) are governed by foreign jurisdictions, which may conflict with the Kenya Data Protection Act.`,
      severity: "critical",
      affected_count: foreignLaw,
    });
  }

  if (confidential > 0) {
    recommendations.push({
      title: "Review Confidential Agreement Security",
      description:
        `${confidential} MOU(s) are marked confidential or secret. Ensure all signatories have completed NDA obligations.`,
      severity: "warning",
    });
  }
  recommendations.push({
    title: "Standardise Termination Clauses",
    description:
      "Create an organisational template for termination clauses based on the 30-day no-fault standard to reduce future exposure.",
    severity: "info",
  });

  const healthDeductions = (withoutTermination * 5) + (foreignLaw * 10) +
    (withoutRenewal * 3);
  const score = Math.max(0, 100 - healthDeductions);

  return {
    executive_summary:
      `The MOU network has ${mous.length} active agreement(s). ${exposures.length} exposure(s) were detected through local analysis. A Gemini API key is required for deep thematic synthesis.`,
    dominant_themes: [
      "Collaborative Agreements",
      "Compliance Tracking",
      "Institutional Partnerships",
    ],
    legal_exposures: exposures,
    strategic_recommendations: recommendations,
    network_health_score: score,
    generated_at: new Date().toISOString(),
    mous_analysed: mous.length,
    provider: "local",
  };
}

export type ClauseRisk = {
  field: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  message: string;
  suggestion?: string;
};

export type ObligationDraft = {
  title: string;
  description: string;
  type: string;
  due_date: string;
  due_date_type?: "fixed" | "relative" | "recurring";
  recurring_pattern?: string;
  confidence_score: number;
  reminder_days_before?: number;
  responsible_party_id?: string;
  source_field?: string;
};

export type AiAnalysisResult = {
  riskScore: number;
  flaggedRisks: ClauseRisk[];
  suggestions: Record<string, string>;
  obligationDrafts: ObligationDraft[];
  explanation: string[];
  provider: "local" | "ollama" | "gemini";
};

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const OLLAMA_URL = Deno.env.get("OLLAMA_URL");
const OLLAMA_MODEL = Deno.env.get("OLLAMA_MODEL") || "llama3";
const OLLAMA_FALLBACK_MODELS_str = Deno.env.get("OLLAMA_FALLBACK_MODELS") || "";
const OLLAMA_FALLBACK_MODELS = OLLAMA_FALLBACK_MODELS_str
  .split(",")
  .map((m) => m.trim())
  .filter((m) => m.length > 0);

function fetchWithTimeout(
  input: RequestInfo,
  init: RequestInit,
  ms: number,
): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    return fetch(input, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

export async function analyzeMOU(
  mou: Pick<
    MOU,
    | "title"
    | "description"
    | "governing_law"
    | "ip_terms"
    | "renewal_terms"
    | "termination_clause"
    | "binding_metadata"
  >,
): Promise<AiAnalysisResult> {
  const local = analyzeLocally(mou);

  if (local.flaggedRisks.length > 0 || local.obligationDrafts.length > 0) {
    return local;
  }

  const ollamaModels: string[] = [OLLAMA_MODEL, ...OLLAMA_FALLBACK_MODELS];
  let current: AiAnalysisResult = local;

  for (const model of ollamaModels) {
    if (!OLLAMA_URL) break;
    try {
      current = await analyzeWithOllama(mou, current, model);
      if (current.provider !== "local" || current.riskScore < 78) {
        return current;
      }
    } catch (error) {
      console.error(
        `Ollama model ${model} failed, trying next model:`,
        error,
      );
      continue;
    }
  }

  if (GEMINI_API_KEY) {
    try {
      return await analyzeWithGemini(mou, current);
    } catch (error) {
      console.error(
        "Gemini analysis failed, falling back to local parser:",
        error,
      );
    }
  }

  return current;
}

export function analyzeLocally(
  mou: Pick<
    MOU,
    | "title"
    | "description"
    | "governing_law"
    | "ip_terms"
    | "renewal_terms"
    | "termination_clause"
    | "binding_metadata"
  >,
): AiAnalysisResult {
  const text = [
    mou.title,
    mou.description,
    mou.governing_law,
    mou.ip_terms,
    mou.renewal_terms,
    mou.termination_clause,
  ].filter(Boolean).join(" \n").toLowerCase();

  const flaggedRisks: ClauseRisk[] = [];
  const obligationDrafts: ObligationDraft[] = [];
  const explanation: string[] = [];

  const dueDateMatches = text.match(
    /\b(?:due|by|within)\s+[^.\n]{0,80}\b(?:days?|weeks?|months?)\b/g,
  ) || [];
  for (const match of dueDateMatches.slice(0, 5)) {
    obligationDrafts.push({
      title: "Detected time-bound obligation",
      description: match,
      type: "reporting",
      due_date: "relative",
      due_date_type: "relative",
      confidence_score: 0.58,
      reminder_days_before: 7,
      source_field: "description",
    });
  }

  if (/shall|must|required/.test(text)) {
    flaggedRisks.push({
      field: "clause",
      severity: "MEDIUM",
      message:
        "Mandatory language detected; confirm whether this clause is intended to be binding.",
      suggestion:
        "Review the clause to ensure the legal effect matches the intended section.",
    });
    explanation.push(
      "Mandatory language is present and should be reviewed for binding intent.",
    );
  }

  if (/indemn|unlimited liability/.test(text)) {
    flaggedRisks.push({
      field: "liability",
      severity: "HIGH",
      message: "Potentially open-ended liability language detected.",
      suggestion:
        "Cap exposure or narrow the indemnity scope where appropriate.",
    });
    explanation.push(
      "Liability language appears broad and needs legal review.",
    );
  }

  return {
    riskScore: flaggedRisks.some((risk) => risk.severity === "HIGH")
      ? 78
      : flaggedRisks.length > 0
      ? 45
      : 12,
    flaggedRisks,
    suggestions: Object.fromEntries(
      flaggedRisks.map((risk) => [risk.field, risk.suggestion || risk.message]),
    ),
    obligationDrafts,
    explanation: explanation.length > 0
      ? explanation
      : ["Local parser found no major issues."],
    provider: "local",
  };
}

async function analyzeWithOllama(
  mou: Pick<
    MOU,
    | "title"
    | "description"
    | "governing_law"
    | "ip_terms"
    | "renewal_terms"
    | "termination_clause"
    | "binding_metadata"
  >,
  local: AiAnalysisResult,
  model: string,
): Promise<AiAnalysisResult> {
  const prompt = `Return only JSON.

Analyze this MOU and provide riskScore, flaggedRisks, suggestions, obligationDrafts, and explanation.

Title: ${mou.title}
Description: ${mou.description || ""}
Governing Law: ${mou.governing_law || ""}
IP Terms: ${mou.ip_terms || ""}
Renewal Terms: ${mou.renewal_terms || ""}
Termination Clause: ${mou.termination_clause || ""}
Binding Metadata: ${JSON.stringify(mou.binding_metadata || {})}

Local baseline:
${JSON.stringify(local)}
`;

  const response = await fetchWithTimeout(`${OLLAMA_URL}/api/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      model,
      prompt,
      stream: false,
      format: "json",
    }),
  }, 8000);

  if (!response.ok) throw new Error(`Ollama returned ${response.status}`);

  const json = await response.json();
  const rawText = json.response || json.message || json.text;
  if (!rawText) return { ...local, provider: "ollama" };

  const parsed = JSON.parse(
    String(rawText).replace(/```json/g, "").replace(/```/g, "").trim(),
  );
  return {
    riskScore: Number(parsed.riskScore ?? local.riskScore),
    flaggedRisks: Array.isArray(parsed.flaggedRisks)
      ? parsed.flaggedRisks
      : local.flaggedRisks,
    suggestions: typeof parsed.suggestions === "object" && parsed.suggestions
      ? parsed.suggestions
      : local.suggestions,
    obligationDrafts: Array.isArray(parsed.obligationDrafts)
      ? parsed.obligationDrafts
      : local.obligationDrafts,
    explanation: Array.isArray(parsed.explanation)
      ? parsed.explanation
      : local.explanation,
    provider: "ollama",
  };
}

async function analyzeWithGemini(
  mou: Pick<
    MOU,
    | "title"
    | "description"
    | "governing_law"
    | "ip_terms"
    | "renewal_terms"
    | "termination_clause"
    | "binding_metadata"
  >,
  local: AiAnalysisResult,
): Promise<AiAnalysisResult> {
  const prompt = `Return only JSON.

Analyze this MOU and provide riskScore, flaggedRisks, suggestions, obligationDrafts, and explanation.

Title: ${mou.title}
Description: ${mou.description || ""}
Governing Law: ${mou.governing_law || ""}
IP Terms: ${mou.ip_terms || ""}
Renewal Terms: ${mou.renewal_terms || ""}
Termination Clause: ${mou.termination_clause || ""}
Binding Metadata: ${JSON.stringify(mou.binding_metadata || {})}

Local baseline:
${JSON.stringify(local)}
`;

  const response = await fetchWithTimeout(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: "application/json" },
      }),
    },
    8000,
  );

  if (!response.ok) throw new Error(`Gemini returned ${response.status}`);

  const json = await response.json();
  let rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) return { ...local, provider: "gemini" };

  rawText = String(rawText).replace(/```json/g, "").replace(/```/g, "").trim();
  const parsed = JSON.parse(rawText);
  return {
    riskScore: Number(parsed.riskScore ?? local.riskScore),
    flaggedRisks: Array.isArray(parsed.flaggedRisks)
      ? parsed.flaggedRisks
      : local.flaggedRisks,
    suggestions: typeof parsed.suggestions === "object" && parsed.suggestions
      ? parsed.suggestions
      : local.suggestions,
    obligationDrafts: Array.isArray(parsed.obligationDrafts)
      ? parsed.obligationDrafts
      : local.obligationDrafts,
    explanation: Array.isArray(parsed.explanation)
      ? parsed.explanation
      : local.explanation,
    provider: "gemini",
  };
}
