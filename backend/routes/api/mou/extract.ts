import { Handlers } from "$fresh/server.ts";
import { Buffer } from "node:buffer";
import unzipper from "npm:unzipper@^0.11.0";

type ExtractedMouPayload = {
  reference_no: string;
  title: string;
  description: string;
  start_date: string;
  end_date: string;
  governing_law: string;
  termination_clause: string;
  ip_terms: string;
  renewal_terms: string;
  party_names?: string[];
  effective_date?: string;
  obligation_hints?: string[];
  binding_metadata?: Record<string, boolean>;
  confidence: number;
  isLikelyMou: boolean;
  reviewMessage: string;
  parser: string;
};

type ParserResult = {
  text: string;
  parser: string;
  confidence: number;
  source: string;
  structured?: {
    party_names?: string[];
    effective_date?: string;
    obligation_hints?: string[];
  };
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

async function tryRunPythonParser(file: File): Promise<ParserResult | null> {
  try {
    const root = Deno.cwd();
    const scriptPath = `${root}/scripts/document_scraper.py`;
    const tempDir = await Deno.makeTempDir();
    const extension = (file.name.split(".").pop() || "bin").toLowerCase();
    const tempPath = `${tempDir}/upload.${extension}`;
    await Deno.writeFile(tempPath, new Uint8Array(await file.arrayBuffer()));

    const command = new Deno.Command("./.venv/bin/python", {
      args: [scriptPath, tempPath],
      cwd: root,
      stdout: "piped",
      stderr: "piped",
    });

    const result = await command.output();
    await Deno.remove(tempPath, { recursive: false }).catch(() => undefined);
    await Deno.remove(tempDir, { recursive: true }).catch(() => undefined);

    if (!result.success) {
      return null;
    }

    const output = new TextDecoder().decode(result.stdout).trim();
    const parsed = JSON.parse(output);
    const content = String(parsed?.content || "").replace(/\s+/g, " ").trim();
    if (!content) {
      return null;
    }

    return {
      text: content,
      parser: parsed?.metadata?.parser || "python-lightweight-parser",
      confidence:
        parsed?.metadata?.content_length && parsed.metadata.content_length > 80
          ? 0.9
          : 0.78,
      source: file.name,
      structured: parsed?.structured || undefined,
    };
  } catch (_) {
    return null;
  }
}

export async function extractTextWithParser(file: File): Promise<string> {
  const pythonResult = await tryRunPythonParser(file);
  if (pythonResult) {
    console.log(
      `Parser path engaged for ${file.name} via ${pythonResult.parser}`,
    );
    return pythonResult.text;
  }

  const rawText = await readExtractableText(file);
  const normalizedText = rawText.replace(/\s+/g, " ").trim();

  if (!normalizedText) {
    return "";
  }

  const parserResult: ParserResult = {
    text: normalizedText,
    parser: "lightweight-text-parser",
    confidence: normalizedText.length > 80 ? 0.84 : 0.68,
    source: file.name,
  };

  if (parserResult.text.length > 0) {
    console.log(
      `Parser path engaged for ${file.name} via ${parserResult.parser}`,
    );
  }

  return parserResult.text;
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

  const title = likelyMou
    ? "Strategic Partnership MOU (Extracted)"
    : "Document review required";
  const referenceNo = likelyMou ? `MOU-${Date.now().toString().slice(-6)}` : "";

  const description = likelyMou
    ? "The uploaded document appears to contain an MOU-style agreement. Review the extracted details and adjust the fields before creating the protocol."
    : DEFAULT_REVIEW;

  let governingLaw = "Kenya";
  if (normalizedText.includes("uganda")) governingLaw = "Uganda";
  else if (normalizedText.includes("tanzania")) governingLaw = "Tanzania";
  else if (normalizedText.includes("kenya")) governingLaw = "Kenya";

  let terminationClause = "";
  if (normalizedText.includes("termination")) {
    terminationClause =
      "termination terms will be defined to cover exit conditions, notice periods, and wrap-up responsibilities in a mutual written agreement.";
  }

  let ipTerms = "";
  if (
    normalizedText.includes("intellectual property") ||
    normalizedText.includes(" ip ") || normalizedText.includes("ip")
  ) {
    ipTerms =
      "the parties intend to clarify ownership, licensing, and handling of intellectual property arising from the collaboration.";
  }

  let renewalTerms = "";
  if (normalizedText.includes("renew")) {
    renewalTerms =
      "the parties intend to confirm whether the arrangement renews automatically or requires mutual written agreement.";
  }

  const startDate = parserMeta?.structured?.effective_date ||
    /\b(\d{4})-(\d{2})-(\d{2})\b/.exec(text)?.[0] ||
    new Date().toISOString().split("T")[0];
  const yearsMatch = /\b(\d+)\s+years?\b/.exec(normalizedText);
  const years = yearsMatch ? Number(yearsMatch[1]) : 1;
  const endDate =
    new Date(Date.now() + years * 365 * 24 * 60 * 60 * 1000).toISOString()
      .split("T")[0];
  const partyNames = parserMeta?.structured?.party_names?.filter(Boolean) || [];
  const obligationHints =
    parserMeta?.structured?.obligation_hints?.filter(Boolean) || [];

  return {
    reference_no: referenceNo,
    title,
    description,
    start_date: startDate,
    end_date: endDate,
    governing_law: governingLaw,
    termination_clause: terminationClause,
    ip_terms: ipTerms,
    renewal_terms: renewalTerms,
    party_names: partyNames,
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

      const parserResult = await tryRunPythonParser(file);
      const extractedText = parserResult?.text ||
        await extractTextWithParser(file);
      const text = [
        file.name,
        file.type || "",
        extractedText,
      ].join(" ");
      const payload = deriveExtractionPayload(file.name, text, {
        parser: parserResult?.parser || "python-lightweight-parser",
        confidence: parserResult?.confidence ??
          (extractedText.length > 80 ? 0.9 : 0.78),
        structured: parserResult?.structured,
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
