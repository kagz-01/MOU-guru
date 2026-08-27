import { Handlers } from "$fresh/server.ts";
import { Buffer } from "node:buffer";
import unzipper from "npm:unzipper@^0.11.0";

type ExtractedMouPayload = {
  reference_no: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  agreement_type?: string;
  business_objective?: string;
  party_names?: string[];
  governing_law: string;
  confidentiality: boolean;
  termination_clause: string;
  ip_terms: string;
  renewal_terms: string;
  effective_date?: string;
  obligation_hints?: string[];
  binding_metadata?: Record<string, boolean>;
  confidence: number;
  isLikelyMou: boolean;
  reviewMessage: string;
  parser: string;
};

const DEFAULT_REVIEW =
  "The document does not clearly resemble an MOU. Please review the file and confirm that it contains the agreement you want to create.";

async function readExtractableText(file: File): Promise<string> {
  const name = (file.name || "").toLowerCase();
  const type = (file.type || "").toLowerCase();

  if (
    name.endsWith(".txt") || name.endsWith(".md") || name.endsWith(".csv") ||
    name.endsWith(".json") || type.startsWith("text/")
  ) {
    return await file.text();
  }

  if (name.endsWith(".html") || name.endsWith(".htm")) {
    return await file.text();
  }

  if (name.endsWith(".docx")) {
    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const zip = await unzipper.Open.buffer(buffer);
      const documentXml = zip.files.find((entry: { path: string }) =>
        entry.path === "word/document.xml"
      );
      if (documentXml) {
        const xml = await documentXml.async("string");
        return xml
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim();
      }
    } catch (error) {
      console.warn("DOCX text extraction failed", error);
    }
  }

  // ODT: ZIP containing content.xml
  if (name.endsWith(".odt")) {
    try {
      const buffer = Buffer.from(await file.arrayBuffer());
      const zip = await unzipper.Open.buffer(buffer);
      const contentXml = zip.files.find((entry: { path: string }) =>
        entry.path === "content.xml"
      );
      if (contentXml) {
        const xml = await contentXml.async("string");
        return xml
          .replace(/<[^>]+>/g, " ")
          .replace(/\s+/g, " ")
          .trim();
      }
    } catch (error) {
      console.warn("ODT text extraction failed", error);
    }
  }

  // RTF: strip control words
  if (name.endsWith(".rtf")) {
    try {
      const raw = await file.text();
      return raw
        .replace(/\{\\[^{}]*\}/g, "")
        .replace(/\\[a-z]+\d*\s?/g, "")
        .replace(/[{}\\]/g, "")
        .replace(/\s+/g, " ")
        .trim();
    } catch (error) {
      console.warn("RTF text extraction failed", error);
    }
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    return new TextDecoder("utf-8", { fatal: false }).decode(bytes)
      // deno-lint-ignore no-control-regex
      .replace(/\u0000/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  } catch (_) {
    return "";
  }
}

export async function extractTextWithParser(file: File): Promise<string> {
  const rawText = await readExtractableText(file);
  const normalizedText = rawText.replace(/\s+/g, " ").trim();

  if (!normalizedText) {
    return "";
  }

  return normalizedText;
}

export function extractPartyNamesFromText(text: string): string[] {
  const normalizedText = text.replace(/\s+/g, " ").trim();
  const betweenMatch = normalizedText.match(
    /between\s+(.+?)\s+(?:and|&)\s+(.+?)(?=[\.,;\n]|$)/i,
  );
  if (betweenMatch) {
    const first = betweenMatch[1].trim().replace(/\s+$/, "");
    const second = betweenMatch[2].trim().replace(/\s+$/, "");
    return [first, second].filter(Boolean);
  }

  const partyMatches = normalizedText.match(
    /party\s+a\s*[:\-]?\s*([^\n\.,;]+)/i,
  );
  const partyBMatches = normalizedText.match(
    /party\s+b\s*[:\-]?\s*([^\n\.,;]+)/i,
  );
  if (partyMatches && partyBMatches) {
    return [partyMatches[1].trim(), partyBMatches[1].trim()].filter(Boolean);
  }

  return [];
}

function extractAgreementTypeFromText(text: string): string {
  const normalizedText = text.toLowerCase();
  if (/non[- ]disclosure|nda/.test(normalizedText)) return "NDA";
  if (/joint venture/.test(normalizedText)) return "Joint Venture";
  if (
    /service agreement|services? agreement|service delivery|service contract/
      .test(normalizedText)
  ) {
    return "Service Agreement";
  }
  if (
    /supply agreement|supplier|sales agreement|vendor|procurement/.test(
      normalizedText,
    )
  ) {
    return "Supply Agreement";
  }
  if (/partnership agreement|partnership/.test(normalizedText)) {
    return "Partnership Agreement";
  }
  return "Other";
}

function extractBusinessObjectiveFromText(text: string): string {
  const objectiveMatch = text.match(
    /(?:purpose|objective|aim|goal|scope)\s*[:\-]\s*([^\.\n]{20,160})/i,
  );
  if (objectiveMatch) {
    return objectiveMatch[1].trim();
  }
  const sentenceMatch = text.match(
    /(?:purpose|objective|aim|scope).{0,120}?\b(\w[\w\s]{20,160}?)\./i,
  );
  if (sentenceMatch) {
    return sentenceMatch[1].trim();
  }
  return "Formalize collaboration between the parties.";
}

export function deriveExtractionPayload(
  filename: string,
  text: string,
  parserMeta?: {
    parser?: string;
    confidence?: number;
    structured?: {
      party_names?: string[];
      effective_date?: string;
      obligation_hints?: string[];
      agreement_type?: string;
      business_objective?: string;
    };
  },
): ExtractedMouPayload {
  const normalizedName = (filename || "").toLowerCase();
  const normalizedText = (text || "").toLowerCase();
  const mouSignals = [
    "memorandum of understanding",
    "mou",
    "partnership",
    "governing law",
    "confidentiality",
    "termination",
    "delivery",
    "scope",
    "parties",
  ];
  const signalHits = mouSignals.filter((signal) =>
    normalizedText.includes(signal)
  );
  const fileLooksLikeDoc = /\.(pdf|doc|docx|odt|rtf|txt|md)$/i.test(
    normalizedName,
  );
  const likelyMou = signalHits.length >= 2 && fileLooksLikeDoc;
  const confidence = Math.min(
    0.99,
    0.45 + signalHits.length * 0.1 + (fileLooksLikeDoc ? 0.1 : 0),
  );

  // --- Extract actual title from text instead of hardcoding ---
  const textLines = text.split(/\n/).map((l: string) => l.trim()).filter(Boolean);
  let extractedTitle = "";
  for (const line of textLines.slice(0, 15)) {
    const up = line.toUpperCase();
    if (/^(PAGE|LOGO|HEADER|FOOTER|CONFIDENTIAL|DRAFT|VERSION|\d+\/\d+)$/.test(up)) continue;
    if (line.length < 3 || line.length > 150) continue;
    if (line === up && line.split(/\s+/).length >= 2) {
      extractedTitle = line;
      break;
    }
  }
  const title = extractedTitle || (likelyMou ? "Extracted MOU" : "Document review required");
  const referenceNo = likelyMou ? `MOU-${Date.now().toString().slice(-6)}` : "";

  const description = likelyMou
    ? "The uploaded document appears to contain an MOU-style agreement. Review the extracted details and adjust the fields before creating the protocol."
    : DEFAULT_REVIEW;

  // --- Governing law: only set if explicitly found ---
  let governingLaw = "";
  if (normalizedText.includes("uganda")) governingLaw = "Uganda";
  else if (normalizedText.includes("tanzania")) governingLaw = "Tanzania";
  else if (normalizedText.includes("kenya")) governingLaw = "Kenya";

  // --- Only populate fields when actual content sections exist ---
  const hasTerminationSection = /\b(termination|terminate|exit\s+conditions?|notice\s+period)\b/i.test(text);
  let terminationClause = "";
  if (hasTerminationSection) {
    terminationClause =
      "termination terms will be defined to cover exit conditions, notice periods, and wrap-up responsibilities.";
  }

  const hasIpSection = /\b(intellectual\s+property|ip\s+rights?|copyright|patent|trademark)\b/i.test(text);
  let ipTerms = "";
  if (hasIpSection) {
    ipTerms =
      "Ownership, licensing, and handling of intellectual property arising from the collaboration will be defined.";
  }

  const hasRenewalSection = /\b(renew(al)?|extend(ed)?|continu(e|ation))\b/i.test(text);
  let renewalTerms = "";
  if (hasRenewalSection) {
    renewalTerms =
      "Renewal terms will specify whether the arrangement renews automatically or requires mutual agreement.";
  }

  const startDate = parserMeta?.structured?.effective_date ||
    /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(text)?.[0] ||
    new Date().toISOString().split("T")[0];
  const yearsMatch = /\b(\d+)\s+years?\b/.exec(normalizedText);
  const years = yearsMatch ? Number(yearsMatch[1]) : 1;
  const endDate =
    new Date(Date.now() + years * 365 * 24 * 60 * 60 * 1000).toISOString()
      .split("T")[0];
  const partyNames = parserMeta?.structured?.party_names?.filter(Boolean) ||
    extractPartyNamesFromText(text);
  const obligationHints =
    parserMeta?.structured?.obligation_hints?.filter(Boolean) || [];
  const agreementType = parserMeta?.structured?.agreement_type ||
    extractAgreementTypeFromText(text);
  const businessObjective = parserMeta?.structured?.business_objective ||
    extractBusinessObjectiveFromText(text);

  return {
    reference_no: referenceNo,
    title,
    description,
    start_date: startDate,
    end_date: endDate,
    agreement_type: agreementType,
    business_objective: businessObjective,
    party_names: partyNames,
    governing_law: governingLaw,
    confidentiality: /CONFIDENTIAL|NON-DISCLOSURE|NDA/i.test(text),
    termination_clause: terminationClause,
    ip_terms: ipTerms,
    renewal_terms: renewalTerms,
    effective_date: startDate,
    obligation_hints: obligationHints,
    binding_metadata: {
      description: likelyMou,
      governing_law: likelyMou,
      ip_terms: Boolean(ipTerms),
      renewal_terms: Boolean(renewalTerms),
      termination_clause: Boolean(terminationClause),
    },
    confidence: Math.min(
      0.99,
      confidence + (parserMeta?.confidence ? parserMeta.confidence * 0.05 : 0),
    ),
    isLikelyMou: likelyMou,
    reviewMessage: likelyMou
      ? `The document looks like it may contain an MOU. Extracted with ${
        parserMeta?.parser || "local heuristics"
      }.`
      : DEFAULT_REVIEW,
    parser: parserMeta?.parser || "lightweight-text-parser",
  };
}

export const handler: Handlers = {
  async POST(req) {
    try {
      const formData = await req.formData();
      const file = formData.get("file") as File;

      if (!file) {
        return new Response(JSON.stringify({ error: "No file provided" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      console.log(
        `Processing file: ${file.name} (${
          file.type || "unknown MIME type"
        }, ${file.size} bytes)`,
      );

      await new Promise((resolve) => setTimeout(resolve, 1000));

      const extractedText = await extractTextWithParser(file);

      // If extraction yields very little text, return a clear guidance message
      if (!extractedText || extractedText.trim().length < 20) {
        const fallback = deriveExtractionPayload(file.name, "", {
          parser: "text-extraction",
          confidence: 0,
        });

        fallback.isLikelyMou = false;
        fallback.confidence = Math.min(0.3, fallback.confidence || 0.3);
        fallback.reviewMessage =
          "Could not extract readable text from the uploaded file. If this is a scanned image PDF, try uploading a text-based PDF or run OCR. Please verify the file contains the agreement you want to create.";

        return new Response(JSON.stringify(fallback), {
          headers: { "Content-Type": "application/json" },
        });
      }

      const text = [file.name, file.type || "", extractedText].join(" ");
      const payload = deriveExtractionPayload(file.name, text, {
        parser: "text-extraction",
        confidence: extractedText.length > 80 ? 0.9 : 0.78,
      });

      return new Response(JSON.stringify(payload), {
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Extraction error:", error);
      return new Response(JSON.stringify({ error: "Extraction failed" }), {
        status: 500,
        headers: { "Content-Type": "application/json" },
      });
    }
  },
};
