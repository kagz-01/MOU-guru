import { type MOU } from "../../../database/models/mou.ts";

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

	if (OLLAMA_URL) {
		try {
			return await analyzeWithOllama(mou, local);
		} catch (error) {
			console.error("Ollama analysis failed, falling back to local parser:", error);
		}
	}

	if (GEMINI_API_KEY) {
		try {
			return await analyzeWithGemini(mou, local);
		} catch (error) {
			console.error("Gemini analysis failed, falling back to local parser:", error);
		}
	}

	return local;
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

	const dueDateMatches = text.match(/\b(?:due|by|within)\s+[^.\n]{0,80}\b(?:days?|weeks?|months?)\b/g) || [];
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
			message: "Mandatory language detected; confirm whether this clause is intended to be binding.",
			suggestion: "Review the clause to ensure the legal effect matches the intended section.",
		});
		explanation.push("Mandatory language is present and should be reviewed for binding intent.");
	}

	if (/indemn|unlimited liability/.test(text)) {
		flaggedRisks.push({
			field: "liability",
			severity: "HIGH",
			message: "Potentially open-ended liability language detected.",
			suggestion: "Cap exposure or narrow the indemnity scope where appropriate.",
		});
		explanation.push("Liability language appears broad and needs legal review.");
	}

	return {
		riskScore: flaggedRisks.some((risk) => risk.severity === "HIGH") ? 78 : flaggedRisks.length > 0 ? 45 : 12,
		flaggedRisks,
		suggestions: Object.fromEntries(flaggedRisks.map((risk) => [risk.field, risk.suggestion || risk.message])),
		obligationDrafts,
		explanation: explanation.length > 0 ? explanation : ["Local parser found no major issues."],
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

	const response = await fetch(`${OLLAMA_URL}/api/generate`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({
			model: OLLAMA_MODEL,
			prompt,
			stream: false,
			format: "json",
		}),
	});

	if (!response.ok) throw new Error(`Ollama returned ${response.status}`);

	const json = await response.json();
	const rawText = json.response || json.message || json.text;
	if (!rawText) return { ...local, provider: "ollama" };

	const parsed = JSON.parse(String(rawText).replace(/```json/g, "").replace(/```/g, "").trim());
	return {
		riskScore: Number(parsed.riskScore ?? local.riskScore),
		flaggedRisks: Array.isArray(parsed.flaggedRisks) ? parsed.flaggedRisks : local.flaggedRisks,
		suggestions: typeof parsed.suggestions === "object" && parsed.suggestions ? parsed.suggestions : local.suggestions,
		obligationDrafts: Array.isArray(parsed.obligationDrafts) ? parsed.obligationDrafts : local.obligationDrafts,
		explanation: Array.isArray(parsed.explanation) ? parsed.explanation : local.explanation,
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

	const response = await fetch(
		`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
		{
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({
				contents: [{ parts: [{ text: prompt }] }],
				generationConfig: { responseMimeType: "application/json" },
			}),
		},
	);

	if (!response.ok) throw new Error(`Gemini returned ${response.status}`);

	const json = await response.json();
	let rawText = json.candidates?.[0]?.content?.parts?.[0]?.text;
	if (!rawText) return { ...local, provider: "gemini" };

	rawText = String(rawText).replace(/```json/g, "").replace(/```/g, "").trim();
	const parsed = JSON.parse(rawText);
	return {
		riskScore: Number(parsed.riskScore ?? local.riskScore),
		flaggedRisks: Array.isArray(parsed.flaggedRisks) ? parsed.flaggedRisks : local.flaggedRisks,
		suggestions: typeof parsed.suggestions === "object" && parsed.suggestions ? parsed.suggestions : local.suggestions,
		obligationDrafts: Array.isArray(parsed.obligationDrafts) ? parsed.obligationDrafts : local.obligationDrafts,
		explanation: Array.isArray(parsed.explanation) ? parsed.explanation : local.explanation,
		provider: "gemini",
	};
}
