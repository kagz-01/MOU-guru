// routes/api/templates/parse.ts
// Server-side PDF/DOCX/TXT file parser for template uploads.
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";
import { MouFormData } from "../../../utils/templates.ts";
import { generateTemplate } from "../../../services/templateGenerator.ts";
import { createTemplateUpload } from "../../../../database/models/template_upload.ts";
import {
  createInMemoryRateLimiter,
  requirePermission,
} from "../../../../utils/guards.ts";

async function parsePdf(buffer: ArrayBuffer): Promise<string> {
  try {
    const pdfjs = await import(
      "https://esm.sh/pdfjs-dist@4.0.379/build/pdf.mjs"
    );
    const loadingTask = pdfjs.getDocument({ data: new Uint8Array(buffer) });
    const pdf = await loadingTask.promise;
    const textParts: string[] = [];

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      const pageText = content.items
        .map((item) => {
          const record = item as { str?: string };
          return record?.str ?? "";
        })
        .join(" ");
      textParts.push(pageText);
    }

    return textParts.join("\n\n");
  } catch (err) {
    console.error("[Template Parse] PDF parsing failed:", err);
    throw new Error(
      "Failed to parse PDF file. Use a searchable PDF with selectable text, not a scanned image.",
    );
  }
}

async function parseDocx(buffer: ArrayBuffer): Promise<string> {
  try {
    const mammoth = await import("https://esm.sh/mammoth@1.8.0");
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    return result.value;
  } catch (err) {
    console.error("[Template Parse] DOCX parsing failed:", err);
    throw new Error(
      "Failed to parse DOCX file. Please upload a valid .docx document.",
    );
  }
}

async function parseDoc(buffer: ArrayBuffer): Promise<string> {
  try {
    // word-extractor expects a file path, so write to a temp file first
    const WordExtractorModule = await import("npm:word-extractor@1.0.4");
    const WordExtractor = WordExtractorModule &&
      (WordExtractorModule.default || WordExtractorModule);
    const tmpPath = await Deno.makeTempFile({
      prefix: "upload-",
      suffix: ".doc",
    });
    await Deno.writeFile(tmpPath, new Uint8Array(buffer));

    const extractor = new WordExtractor();
    // extractor.extract returns a promise resolving to an object with getBody()
    const extracted = await extractor.extract(tmpPath);
    let body = "";
    try {
      body = typeof extracted.getBody === "function"
        ? extracted.getBody()
        : String((extracted as any).body || "");
    } catch (_e) {
      body = String((extracted as any).body || "");
    }

    try {
      await Deno.remove(tmpPath);
    } catch (_) {
      // ignore cleanup errors
    }

    return body || "";
  } catch (err) {
    console.error("[Template Parse] DOC parsing failed:", err);
    throw new Error(
      "Failed to parse DOC file. Please upload a valid .doc document.",
    );
  }
}

function sanitizeHtml(html: string): string {
  let sanitized = html || "";
  sanitized = sanitized.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, "");
  sanitized = sanitized.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, "");
  sanitized = sanitized.replace(
    /<(\/)?(html|body|head|meta|title|link|iframe|object|embed|style|script)[^>]*>/gi,
    "",
  );
  sanitized = sanitized.replace(/\s(on\w+)\s*=\s*(['"]).*?\2/gi, "");
  sanitized = sanitized.replace(
    /\s(href|src)\s*=\s*(['"])(javascript:|data:)[^'">]*\2/gi,
    "",
  );

  const allowedTags = new Set([
    "p",
    "h1",
    "h2",
    "h3",
    "h4",
    "h5",
    "h6",
    "strong",
    "b",
    "em",
    "i",
    "u",
    "ul",
    "ol",
    "li",
    "br",
    "hr",
    "a",
    "table",
    "thead",
    "tbody",
    "tr",
    "td",
    "th",
    "div",
    "span",
  ]);

  sanitized = sanitized.replace(
    /<\/?([a-z][a-z0-9]*)\b[^>]*>/gi,
    (match, tag) => {
      return allowedTags.has(tag.toLowerCase())
        ? match.replace(/\s(style|on\w+|formaction|xmlns)=(['"]).*?\2/gi, "")
        : "";
    },
  );

  return sanitized;
}

async function parseOdt(buffer: ArrayBuffer): Promise<string> {
  try {
    const zip = await import("https://esm.sh/jszip@3.10.1");
    const zipData = await zip.load(buffer);
    const contentXml = zipData.file("content.xml");
    if (!contentXml) return "";
    const xml = await contentXml.async("string");
    return xml
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/\s+/g, " ")
      .trim();
  } catch (err) {
    console.error("[Template Parse] ODT parsing failed:", err);
    throw new Error("Failed to parse ODT file. Please upload a valid .odt document.");
  }
}

async function parseRtf(buffer: ArrayBuffer): Promise<string> {
  try {
    const text = new TextDecoder("utf-8", { fatal: false }).decode(buffer);
    return text
      .replace(/\{\\[^{}]*\}/g, "")
      .replace(/\\[a-z]+\d*\s?/g, "")
      .replace(/[{}\\]/g, "")
      .replace(/\u0000/g, " ")
      .replace(/\s+/g, " ")
      .trim();
  } catch (err) {
    console.error("[Template Parse] RTF parsing failed:", err);
    throw new Error("Failed to parse RTF file. Please upload a valid .rtf document.");
  }
}

function safeString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function safeBoolean(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") {
    return value.toLowerCase() === "true" || value === "1";
  }
  return fallback;
}

const parseRateLimiter = createInMemoryRateLimiter({
  windowMs: 60_000,
  maxRequests: 30,
});

function getTemplateParseRateLimitKey(req: Request, userId: string | null) {
  const forwarded = req.headers.get("x-forwarded-for") ||
    req.headers.get("cf-connecting-ip") ||
    "unknown";
  return userId ? `parse:${userId}` : `parse:ip:${forwarded}`;
}

async function saveUploadedTemplateFile(file: File): Promise<string> {
  const uploadsDir = "./static/uploads";
  await Deno.mkdir(uploadsDir, { recursive: true });
  const safeName = file.name
    .replace(/[^a-zA-Z0-9._-]/g, "_")
    .replace(/\.{2,}/g, ".")
    .replace(/^[._-]+/, "")
    .slice(0, 200);
  const storedName = `${Date.now()}-${safeName}`;
  const filePath = `${uploadsDir}/${storedName}`;
  const bytes = await file.arrayBuffer();
  await Deno.writeFile(filePath, new Uint8Array(bytes));
  return `/static/uploads/${storedName}`;
}

function normalizeAiResponse(
  gen: unknown,
  heuristic: MouFormData,
): MouFormData | null {
  if (!gen || typeof gen !== "object") return null;
  const obj = gen as Record<string, unknown>;

  const contentHtml = sanitizeHtml(
    safeString(obj.content_html) || heuristic.content_html || "",
  );
  const title = safeString(obj.title) || heuristic.title;
  const descriptionRaw = safeString(obj.description) || heuristic.description;

  // Sanitize AI fields to remove any instruction/prompt fragments that may
  // have been echoed by the model (e.g., "Normalize the following..." or
  // markers like "EXTRACTED TEXT:").
  function stripInstructionFragments(s: string) {
    if (!s) return s;
    // remove common instruction prefixes
    s = s.replace(/^\s*(Normalize the following[\s\S]*?:)/i, "");
    s = s.replace(/^\s*EXTRACTED TEXT:\s*/i, "");
    s = s.replace(/^\s*User request:\s*/i, "");
    s = s.replace(/^\s*Return only valid JSON[.:]?\s*/i, "");
    s = s.replace(/^\s*Generated:\s*/i, "");
    // trim long leading instruction-looking lines
    const lines = s.split(/\r?\n/).map((l) => l.trim());
    while (
      lines.length &&
      /^(normalize|extract|return only|instructions?|prompt)\b/i.test(lines[0])
    ) {
      lines.shift();
    }
    return lines.join("\n").trim();
  }
  const titleSanitized = stripInstructionFragments(title)
    .split(/\r?\n/)[0]
    .trim()
    .slice(0, 200);

  // aggressively post-process description: strip common auto-gen phrases,
  // drop short heading-like leading lines, and truncate to a reasonable length.
  let description = stripInstructionFragments(descriptionRaw || "");
  // remove common auto-generated boilerplate
  description = description.replace(
    /^\s*(auto[- ]generated[:\-]?|generated[:\-]?|this is an auto-generated[:\-]?|please review and edit[:\-]?)/i,
    "",
  );
  // remove a leading 'template for: <title>' line entirely by line-splitting
  {
    const _lines = description.split(/\r?\n/);
    if (_lines.length && /^\s*template\s*for[:\-\s]?/i.test(_lines[0])) {
      _lines.shift();
      description = _lines.join("\n");
    }
  }
  // split into lines and drop leading heading-like lines (short, all-caps or markers)
  const dlines = description.split(/\r?\n/).map((l) => l.trim()).filter(
    Boolean,
  );
  while (
    dlines.length &&
    (dlines[0].length < 60 && /^[A-Z0-9\s\[\]()-]{1,40}$/.test(dlines[0]))
  ) {
    dlines.shift();
  }
  description = dlines.join("\n\n").trim().slice(0, 600);

  const contentHtmlSanitized = stripInstructionFragments(contentHtml);
  if (!title || !contentHtml) return null;

  const bindingMetadata =
    typeof obj.binding_metadata === "object" && obj.binding_metadata !== null
      ? {
        description: safeBoolean(
          (obj.binding_metadata as Record<string, unknown>).description,
          heuristic.binding_metadata.description,
        ),
        governing_law: safeBoolean(
          (obj.binding_metadata as Record<string, unknown>).governing_law,
          heuristic.binding_metadata.governing_law,
        ),
        ip_terms: safeBoolean(
          (obj.binding_metadata as Record<string, unknown>).ip_terms,
          heuristic.binding_metadata.ip_terms,
        ),
        renewal_terms: safeBoolean(
          (obj.binding_metadata as Record<string, unknown>).renewal_terms,
          heuristic.binding_metadata.renewal_terms,
        ),
        termination_clause: safeBoolean(
          (obj.binding_metadata as Record<string, unknown>).termination_clause,
          heuristic.binding_metadata.termination_clause,
        ),
      }
      : heuristic.binding_metadata;

  return {
    reference_no: safeString(obj.reference_no),
    title: titleSanitized,
    start_date: safeString(obj.start_date),
    end_date: safeString(obj.end_date),
    agreement_type: safeString(obj.agreement_type) || heuristic.agreement_type,
    business_objective: safeString(obj.business_objective) ||
      heuristic.business_objective,
    party_names: Array.isArray(obj.party_names)
      ? (obj.party_names as string[])
      : heuristic.party_names,
    description,
    governing_law: safeString(obj.governing_law) || heuristic.governing_law,
    confidentiality: safeBoolean(
      obj.confidentiality,
      heuristic.confidentiality,
    ),
    ip_terms: safeString(obj.ip_terms),
    renewal_terms: safeString(obj.renewal_terms),
    termination_clause: safeString(obj.termination_clause),
    owning_department_id: Number(obj.owning_department_id) ||
      heuristic.owning_department_id,
    binding_metadata: bindingMetadata,
    content_html: contentHtmlSanitized,
    source_template_id: safeString(obj.source_template_id) || undefined,
  };
}

function heuristicExtract(text: string): MouFormData {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);

  // --- Title: look for a title-like line, not just line[0] ---
  let title = "";
  for (const line of lines.slice(0, 15)) {
    const up = line.toUpperCase();
    // skip boilerplate headers, page numbers, logos
    if (/^(PAGE|LOGO|HEADER|FOOTER|CONFIDENTIAL|DRAFT|VERSION|\d+\/\d+)$/.test(up)) continue;
    if (line.length < 3 || line.length > 150) continue;
    // prefer ALL CAPS or Title Case lines that look like headings
    if (
      (line === up && line.split(/\s+/).length >= 2) ||
      /^[A-Z][a-z]+(\s+[A-Z][a-z]+)+/.test(line)
    ) {
      title = line;
      break;
    }
  }
  if (!title) title = lines[0]?.substring(0, 100) || "";

  // --- Section splitter ---
  const sections: Record<string, string[]> = {};
  let current = "BODY";
  sections[current] = [];
  for (const line of lines) {
    const up = line.toUpperCase();
    if (
      /^(PARTIES|PURPOSE|TERMS|TERMS AND CONDITIONS|TERMS & CONDITIONS|MILESTONES|DELIVERABLES|PAYMENT|SCOPE|GOVERNING LAW|CONFIDENTIALITY|DURATION|EFFECTIVE DATE|SIGNATURE)$/
        .test(up)
    ) {
      current = up;
      sections[current] = [];
      continue;
    }
    sections[current].push(line);
  }

  const description = (sections["PURPOSE"] || []).slice(0, 6).join("\n\n");

  // --- Agreement type: only match when keyword is in a heading or prominent position ---
  let inferredType = "";
  const headingLines = lines.filter((l) => l === l.toUpperCase() && l.split(/\s+/).length >= 2);
  const headingText = headingLines.join(" ");
  if (/CONFIDENTIAL|NON-DISCLOSURE|\bNDA\b/.test(headingText)) inferredType = "NDA";
  else if (/SERVICE LEVEL|SERVICE AGREEMENT|\bSLA\b/.test(headingText)) inferredType = "Service Agreement";
  else if (/JOINT VENTURE|EQUITY SPLIT/.test(headingText)) inferredType = "Joint Venture";
  else if (/SUPPLY AGREEMENT|DELIVERY TERMS/.test(headingText)) inferredType = "Supply Agreement";
  else if (/PARTNERSHIP AGREEMENT/.test(headingText)) inferredType = "Partnership Agreement";

  // --- Party names: only from structured patterns, not random text ---
  const partiesSection = (sections["PARTIES"] || []).join(" \n");
  const partyNames: string[] = ["", ""];
  const partyRegex = /^Party\s*(?:A|1)\s*[:\-]\s*(.+)/i;
  const partyRegexB = /^Party\s*(?:B|2)\s*[:\-]\s*(.+)/i;
  // Between regex: require capitalized words (proper nouns/org names), not random text
  const betweenRegex = /\bBETWEEN\s+([A-Z][A-Za-z\s&,.'"]{3,80})\s+AND\s+([A-Z][A-Za-z\s&,.'"]{3,80})/;

  let m = partiesSection.match(partyRegex);
  if (m && m[1]) partyNames[0] = m[1].trim();
  m = partiesSection.match(partyRegexB);
  if (m && m[1]) partyNames[1] = m[1].trim();

  if ((!partyNames[0] || !partyNames[1]) && betweenRegex.test(text)) {
    const mb = text.match(betweenRegex);
    if (mb && mb[1] && mb[2]) {
      partyNames[0] = mb[1].trim();
      partyNames[1] = mb[2].trim();
    }
  }

  // fallback: look for lines like "Party A: Name" within the whole text
  if (!partyNames[0] || !partyNames[1]) {
    const allParties = [] as string[];
    for (const l of lines) {
      const mA = l.match(/Party\s*(?:A|1)\s*[:\-]\s*(.+)/i);
      const mB = l.match(/Party\s*(?:B|2)\s*[:\-]\s*(.+)/i);
      if (mA && mA[1]) allParties.push(mA[1].trim());
      if (mB && mB[1]) allParties.push(mB[1].trim());
    }
    if (allParties.length >= 2) {
      partyNames[0] = partyNames[0] || allParties[0];
      partyNames[1] = partyNames[1] || allParties[1];
    }
  }

  const content_html_parts: string[] = [];
  for (const k of Object.keys(sections)) {
    content_html_parts.push(`<h3>${k}</h3>`);
    content_html_parts.push(`<p>${sections[k].join(" ")}</p>`);
  }

  const structured: MouFormData = {
    reference_no: "",
    title: title.substring(0, 200),
    start_date: "",
    end_date: "",
    agreement_type: inferredType,
    business_objective: "",
    party_names: partyNames.filter(Boolean).length >= 2 ? partyNames : ["", ""],
    description: description.substring(0, 2000),
    governing_law: "",
    confidentiality: Boolean(sections["CONFIDENTIALITY"]) ||
      /CONFIDENTIAL|NON-DISCLOSURE|\bNDA\b/.test(headingText),
    ip_terms: "",
    renewal_terms: "",
    termination_clause: "",
    owning_department_id: 1,
    binding_metadata: {
      description: Boolean(description),
      governing_law: false,
      ip_terms: false,
      renewal_terms: false,
      termination_clause: false,
    },
    content_html: sanitizeHtml(content_html_parts.join("\n")),
    source_template_id: undefined,
  };
  return structured;
}

export const handler: Handlers = {
  async POST(req) {
    try {
      const cookies = req.headers.get("cookie") || "";
      const tokenMatch = cookies.match(/auth_token=([^;]+)/);
      const token = tokenMatch ? tokenMatch[1] : null;

      if (!token) {
        return new Response(JSON.stringify({ error: "Unauthorized" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const user = await verifyJWT(token);
      if (!user) {
        return new Response(JSON.stringify({ error: "Invalid session" }), {
          status: 401,
          headers: { "Content-Type": "application/json" },
        });
      }

      const rateLimitResponse = parseRateLimiter.check(
        req,
        getTemplateParseRateLimitKey(req, user.user_id ?? null),
      );
      if (rateLimitResponse) return rateLimitResponse;

      const formData = await req.formData();
      const file = formData.get("file") as File | null;

      if (!file) {
        return new Response(JSON.stringify({ error: "No file provided" }), {
          status: 400,
          headers: { "Content-Type": "application/json" },
        });
      }

      const maxSize = 10 * 1024 * 1024; // 10MB
      if (file.size > maxSize) {
        return new Response(
          JSON.stringify({ error: "File too large (max 10MB)" }),
          {
            status: 400,
            headers: { "Content-Type": "application/json" },
          },
        );
      }

      const buffer = await file.arrayBuffer();
      let content = "";
      const fileName = file.name.toLowerCase();

      if (fileName.endsWith(".pdf")) {
        content = await parsePdf(buffer);
      } else if (fileName.endsWith(".docx")) {
        content = await parseDocx(buffer);
      } else if (fileName.endsWith(".doc")) {
        content = await parseDoc(buffer);
      } else if (fileName.endsWith(".odt")) {
        content = await parseOdt(buffer);
      } else if (fileName.endsWith(".rtf")) {
        content = await parseRtf(buffer);
      } else if (fileName.endsWith(".txt") || fileName.endsWith(".md")) {
        content = new TextDecoder().decode(buffer);
      } else {
        return new Response(
          JSON.stringify({
            error:
              "Unsupported file format. Accepted: PDF, DOCX, DOC, ODT, RTF, TXT, MD.",
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      if (!content.trim()) {
        return new Response(
          JSON.stringify({ error: "Could not extract text from file" }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      const heuristic = heuristicExtract(content);

      // Check whether the client asked for AI normalization
      const useAiFlag = (formData.get("use_ai") as string) || "false";
      const useAi = useAiFlag === "true" || useAiFlag === "1";

      let aiStructured: MouFormData | null = null;
      let ai_error: string | null = null;

      if (useAi) {
        const permissionResponse = requirePermission(
          { role: String(user.role ?? "") },
          "synthesis:run",
        );
        if (permissionResponse) return permissionResponse;

        try {
          const prompt =
            `Normalize the following extracted MOU text into a JSON object matching this schema: {reference_no,title,start_date,end_date,description,governing_law,confidentiality,ip_terms,renewal_terms,termination_clause,owning_department_id,binding_metadata,content_html,source_template_id}. Return only valid JSON.\n\nEXTRACTED TEXT:\n${content}`;
          const gen = await generateTemplate(prompt);
          const normalized = normalizeAiResponse(gen, heuristic);

          if (!normalized) {
            throw new Error(
              "AI response could not be normalized into valid MouFormData",
            );
          }

          aiStructured = normalized;
        } catch (e) {
          console.error("[Template Parse] AI normalization failed:", e);
          ai_error = e instanceof Error ? e.message : String(e);
          aiStructured = null;
        }
      }

      const storageUrl = await saveUploadedTemplateFile(file);
      const uploadRecord = await createTemplateUpload({
        owner_id: user.user_id,
        tenant_id: user.tenant_id ?? null,
        file_name: file.name,
        storage_url: storageUrl,
        mime_type: file.type || null,
        file_size: file.size,
        parsed_text: content.trim(),
        normalized_json: aiStructured ?? heuristic,
        ai_used: useAi,
        ai_error,
        source_template_id: safeString(formData.get("source_template_id")),
      });

      return new Response(
        JSON.stringify({
          success: true,
          upload_id: uploadRecord?.upload_id ?? null,
          storage_url: storageUrl,
          ai_used: useAi,
          content: content.trim(),
          filename: file.name,
          size: file.size,
          structured: heuristic,
          ai_structured: aiStructured,
          ai_error,
        }),
        { headers: { "Content-Type": "application/json" } },
      );
    } catch (err) {
      console.error("[Template Parse] Error:", err);
      return new Response(
        JSON.stringify({
          error: err instanceof Error ? err.message : "File parsing failed",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  },
};
