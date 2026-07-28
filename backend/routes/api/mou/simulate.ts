// routes/api/mou/simulate.ts
// Phase 3: What-If Dispute Simulation & Legal Risk Analysis
import { Handlers } from "$fresh/server.ts";
import {
  getAccessibleMOUById,
  type MOU,
} from "../../../../database/models/mou.ts";
import * as disputeModel from "../../../../database/models/dispute.ts";
import { getObligationsByMOU } from "../../../../database/models/obligation.ts";
import { type JWTPayload, verifyJWT } from "../../../../utils/auth.ts";

const GEMINI_API_KEY = Deno.env.get("GEMINI_API_KEY");
const OLLAMA_URL = Deno.env.get("OLLAMA_URL");
const OLLAMA_MODEL = Deno.env.get("OLLAMA_MODEL") || "llama3";

export const handler: Handlers = {
  async POST(req, _ctx) {
    try {
      // 1. Authenticate user
      const cookies = req.headers.get("cookie");
      const tokenMatch = cookies?.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(
          JSON.stringify({ error: true, message: "Unauthorized" }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }

      const user = await verifyJWT(token) as JWTPayload | null;
      if (!user) {
        return new Response(
          JSON.stringify({ error: true, message: "Invalid session" }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }

      // 2. Parse request
      const {
        mou_id,
        scenario_title,
        scenario_description,
        breach_party_id,
        breach_scenario,
      } = await req.json();

      if (!mou_id || !scenario_title || !scenario_description) {
        return new Response(
          JSON.stringify({
            error: true,
            message:
              "mou_id, scenario_title, and scenario_description are required",
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // 3. Fetch MOU and obligations for context
      console.log(`📋 Loading MOU context for simulation: ${mou_id}`);
      if (!user.tenant_id) {
        return new Response(
          JSON.stringify({ error: true, message: "Tenant context required" }),
          { status: 403, headers: { "Content-Type": "application/json" } },
        );
      }

      const mou = await getAccessibleMOUById(mou_id, user.tenant_id);
      if (!mou) {
        return new Response(
          JSON.stringify({ error: true, message: "MOU not found" }),
          { status: 404, headers: { "Content-Type": "application/json" } },
        );
      }

      if (!mou.is_finalized) {
        return new Response(
          JSON.stringify({
            error: true,
            message:
              "Can only simulate disputes on finalized MOUs. Please finalize the MOU first.",
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      const obligations = await getObligationsByMOU(mou_id);
      console.log(`  Loaded ${obligations.length} obligations for context`);

      // 4. Simulate dispute (with AI or fallback)
      console.log("⚖️  Running dispute simulation...");
      let analysis;
      try {
        if (GEMINI_API_KEY) {
          console.log("  🤖 Using Gemini AI for dispute analysis...");
          analysis = await simulateDisputeWithGemini(
            mou,
            obligations,
            scenario_title,
            scenario_description,
            breach_scenario,
          );
        } else if (OLLAMA_URL) {
          console.log("  🦙 Using Ollama AI for dispute analysis...");
          analysis = await simulateDisputeWithOllama(
            mou,
            obligations,
            scenario_title,
            scenario_description,
            breach_scenario,
          );
        } else {
          console.log("  🛡️  Using local rule-based dispute analysis...");
          analysis = simulateDisputeLocally(
            mou,
            obligations,
            scenario_title,
            scenario_description,
          );
        }
      } catch (err) {
        console.error("  Dispute analysis failed:", err);
        analysis = simulateDisputeLocally(
          mou,
          obligations,
          scenario_title,
          scenario_description,
        );
      }

      // 5. Store simulation in database
      console.log("💾 Storing simulation results...");
      const createdBy = user.user_id || user.sub;
      if (!createdBy) {
        return new Response(
          JSON.stringify({
            error: true,
            message: "Invalid authenticated user",
          }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        );
      }

      const simulation = await disputeModel.createDisputeSimulation({
        mou_id,
        created_by: createdBy,
        scenario_title,
        scenario_description,
        breach_party_id,
        breach_scenario: breach_scenario || scenario_description,
        ai_analysis: analysis.ai_analysis,
        legal_risk_level: analysis.legal_risk_level,
        recommended_remedies: analysis.recommended_remedies,
        estimated_impact_text: analysis.estimated_impact_text,
        estimated_impact_financial: analysis.estimated_impact_financial,
      });

      return new Response(
        JSON.stringify({
          success: true,
          simulation_id: simulation.simulation_id,
          scenario_title: simulation.scenario_title,
          legal_risk_level: simulation.legal_risk_level,
          ai_analysis: simulation.ai_analysis,
          recommended_remedies: simulation.recommended_remedies,
          estimated_impact_text: simulation.estimated_impact_text,
          estimated_impact_financial: simulation.estimated_impact_financial,
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    } catch (error) {
      console.error("❌ Simulation failed:", error);
      return new Response(
        JSON.stringify({
          error: true,
          message: error instanceof Error ? error.message : "Simulation failed",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};

// ============================================================================
// DISPUTE SIMULATION FUNCTIONS
// ============================================================================

interface DisputeAnalysis {
  ai_analysis: string;
  legal_risk_level: "low" | "medium" | "high" | "critical";
  recommended_remedies: string;
  estimated_impact_text: string;
  estimated_impact_financial?: number;
}

async function simulateDisputeWithGemini(
  mou: MOU,
  obligations: Awaited<ReturnType<typeof getObligationsByMOU>>,
  scenario_title: string,
  scenario_description: string,
  _breach_scenario?: string,
): Promise<DisputeAnalysis> {
  const obligationsSummary = obligations
    .map(
      (o) =>
        `- ${o.title} (Due: ${
          new Date(o.due_date).toLocaleDateString()
        }, Type: ${o.obligation_type || "general"})`,
    )
    .join("\n");

  const prompt = `
You are an expert legal counsel specializing in breach of contract analysis and dispute resolution.

Analyze the following "what-if" breach scenario for this MOU and provide:
1. Detailed legal analysis
2. Risk assessment (low/medium/high/critical)
3. Recommended remedies and actions
4. Estimated impact (financial and non-financial)

MOU Context:
- Title: ${mou.title}
- Reference: ${mou.reference_no}
- Start Date: ${new Date(mou.start_date).toLocaleDateString()}
- End Date: ${new Date(mou.end_date).toLocaleDateString()}
- Governing Law: ${mou.governing_law || "Not specified"}
- Termination Clause: ${mou.termination_clause || "Not specified"}

Key Obligations:
${obligationsSummary}

Scenario to Analyze:
Title: ${scenario_title}
Description: ${scenario_description}

Provide a structured legal analysis in JSON format with these fields:
{
  "legal_risk_level": "low" | "medium" | "high" | "critical",
  "ai_analysis": "Detailed legal analysis of the breach scenario",
  "recommended_remedies": "List of recommended actions and remedies",
  "estimated_impact_text": "Description of estimated impact",
  "estimated_impact_financial": number (estimated financial impact in USD, or null)
}

Return ONLY valid JSON with no markdown formatting or backticks.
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

  rawText = rawText.replace(/```json/g, "").replace(/```/g, "").trim();
  return JSON.parse(rawText);
}

async function simulateDisputeWithOllama(
  mou: MOU,
  obligations: Awaited<ReturnType<typeof getObligationsByMOU>>,
  scenario_title: string,
  scenario_description: string,
  _breach_scenario?: string,
): Promise<DisputeAnalysis> {
  const obligationsSummary = obligations
    .map(
      (o) =>
        `- ${o.title} (Due: ${
          new Date(o.due_date).toLocaleDateString()
        }, Type: ${o.obligation_type || "general"})`,
    )
    .join("\n");

  const prompt = `
You are an expert legal counsel specializing in breach of contract analysis and dispute resolution.

Analyze the following "what-if" breach scenario for this MOU and provide:
1. Detailed legal analysis
2. Risk assessment (low/medium/high/critical)
3. Recommended remedies and actions
4. Estimated impact (financial and non-financial)

MOU Context:
- Title: ${mou.title}
- Reference: ${mou.reference_no}
- Start Date: ${new Date(mou.start_date).toLocaleDateString()}
- End Date: ${new Date(mou.end_date).toLocaleDateString()}
- Governing Law: ${mou.governing_law || "Not specified"}
- Termination Clause: ${mou.termination_clause || "Not specified"}

Key Obligations:
${obligationsSummary}

Scenario to Analyze:
Title: ${scenario_title}
Description: ${scenario_description}

Provide a structured legal analysis in JSON format with these fields:
{
  "legal_risk_level": "low" | "medium" | "high" | "critical",
  "ai_analysis": "Detailed legal analysis of the breach scenario",
  "recommended_remedies": "List of recommended actions and remedies",
  "estimated_impact_text": "Description of estimated impact",
  "estimated_impact_financial": number (estimated financial impact in USD, or null)
}

Return ONLY valid JSON with no markdown formatting or backticks.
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

function simulateDisputeLocally(
  mou: MOU,
  obligations: Awaited<ReturnType<typeof getObligationsByMOU>>,
  scenario_title: string,
  scenario_description: string,
): DisputeAnalysis {
  // Rule-based fallback analysis
  let riskLevel: "low" | "medium" | "high" | "critical" = "medium";
  const lowerDesc = scenario_description.toLowerCase();
  const _lowerTitle = scenario_title.toLowerCase();

  // Risk scoring
  if (
    lowerDesc.includes("payment") ||
    lowerDesc.includes("payment miss") ||
    lowerDesc.includes("non-payment")
  ) {
    riskLevel = "high";
  }
  if (
    lowerDesc.includes("breach") ||
    lowerDesc.includes("termination") ||
    lowerDesc.includes("default")
  ) {
    riskLevel = "critical";
  }
  if (
    lowerDesc.includes("delay") ||
    lowerDesc.includes("late") ||
    lowerDesc.includes("minor")
  ) {
    riskLevel = "low";
  }

  const hasTerminationClause = !!mou.termination_clause;
  const hasGoverningLaw = !!mou.governing_law;
  const numObligations = obligations.length;

  const remedies = [];
  if (hasTerminationClause) {
    remedies.push(
      "Invoke termination clause for material breach if applicable",
    );
  }
  remedies.push("Send formal notice of breach and cure period demand");
  remedies.push("Document all damages with supporting evidence");
  remedies.push("Escalate to legal counsel for enforcement consideration");
  if (hasGoverningLaw) {
    remedies.push(
      `Prepare for dispute resolution under ${mou.governing_law} law`,
    );
  }

  const analysis = `
This scenario describes a potential breach of the MOU "${mou.title}" (${mou.reference_no}).

Key Considerations:
- The MOU contains ${numObligations} extracted obligations
- Termination clause is ${hasTerminationClause ? "present" : "absent"}
- Governing law: ${mou.governing_law || "Not specified"}
- The scenario concerns: ${scenario_title}

Legal Assessment:
${scenario_description}

This constitutes a ${riskLevel}-level risk breach that could result in:
- Contract termination rights
- Liability for damages
- Potential dispute escalation
- Relationship disruption
`;

  return {
    ai_analysis: analysis,
    legal_risk_level: riskLevel,
    recommended_remedies: remedies.join("\n"),
    estimated_impact_text:
      `Potential impact depends on remedy pursued and settlement negotiation outcomes. Recommend legal review.`,
    estimated_impact_financial: riskLevel === "critical"
      ? 50000
      : riskLevel === "high"
      ? 25000
      : 10000,
  };
}
