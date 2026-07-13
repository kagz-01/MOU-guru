// routes/api/mou/analyze.ts
import { Handlers } from "$fresh/server.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const OLLAMA_URL = Deno.env.get("OLLAMA_URL");
const OLLAMA_MODEL = Deno.env.get("OLLAMA_MODEL") || "llama3";

export const handler: Handlers = {
  async POST(req, _ctx) {
    try {
      const data = await req.json();

      // 1. Run analysis
      let result;
      if (GEMINI_API_KEY) {
        console.log("🤖 Running Gemini AI Playbook Analysis...");
        try {
          result = await analyzeWithGemini(data);
        } catch (geminiError) {
          console.error("Gemini failed, falling back:", geminiError);
          if (OLLAMA_URL) {
            console.log("🦙 Running Ollama AI Playbook Analysis (Fallback)...");
            try {
              result = await analyzeWithOllama(data);
            } catch (ollamaError) {
              console.error(
                "Ollama failed, falling back to local:",
                ollamaError,
              );
              result = analyzeLocally(data);
            }
          } else {
            result = analyzeLocally(data);
          }
        }
      } else if (OLLAMA_URL) {
        console.log("🦙 Running Ollama AI Playbook Analysis...");
        try {
          result = await analyzeWithOllama(data);
        } catch (ollamaError) {
          console.error("Ollama failed, falling back to local:", ollamaError);
          result = analyzeLocally(data);
        }
      } else {
        console.log(
          "🛡️ Running enhanced local rule-based Playbook Analysis (Fallback)...",
        );
        result = analyzeLocally(data);
      }

      return new Response(JSON.stringify(result), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (err) {
      console.error("AI Analysis failed:", err);
      return new Response(
        JSON.stringify({
          error: true,
          message: err instanceof Error ? err.message : "Analysis failed",
          riskScore: 0,
          flaggedRisks: [],
          suggestions: {},
        }),
        { status: 500 },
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
}

interface FlaggedRisk {
  field: string;
  severity: "LOW" | "MEDIUM" | "HIGH";
  message: string;
  option: string;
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

async function analyzeWithGemini(data: MouAnalysisInput) {
  const prompt = `
You are an expert corporate counsel and legal playbook auditor. Analyze this Memorandum of Understanding (MOU) draft for legal risks, with a specific focus on "accidental enforceability" (e.g., whether non-binding sections use words like "shall" or "agree" that make them look like binding contracts, or whether binding sections lack proper definitions).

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
      "option": string (how to fix it, e.g. toggling binding, rewriting)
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

  const url =
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: { responseMimeType: "application/json" },
    }),
  });

  if (!response.ok) {
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const json = await response.json();
  let rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!rawText) throw new Error("Empty response from Gemini API");

  // Clean markdown block if model outputted it despite instructions
  rawText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();

  return JSON.parse(rawText);
}

async function analyzeWithOllama(data: MouAnalysisInput) {
  const prompt = `
You are an expert corporate counsel and legal playbook auditor. Analyze this Memorandum of Understanding (MOU) draft for legal risks, with a specific focus on "accidental enforceability" (e.g., whether non-binding sections use words like "shall" or "agree" that make them look like binding contracts, or whether binding sections lack proper definitions).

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
      "option": string (how to fix it, e.g. toggling binding, rewriting)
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
