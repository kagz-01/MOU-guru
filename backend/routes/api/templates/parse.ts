// routes/api/templates/parse.ts
// Server-side PDF/DOCX/TXT file parser for template uploads.
import { Handlers } from "$fresh/server.ts";
import { verifyJWT } from "../../../../utils/auth.ts";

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
        .map((item: { str: string }) => item.str)
        .join(" ");
      textParts.push(pageText);
    }

    return textParts.join("\n\n");
  } catch (err) {
    console.error("[Template Parse] PDF parsing failed:", err);
    throw new Error("Failed to parse PDF file");
  }
}

async function parseDocx(buffer: ArrayBuffer): Promise<string> {
  try {
    const mammoth = await import("https://esm.sh/mammoth@1.8.0");
    const result = await mammoth.extractRawText({ arrayBuffer: buffer });
    return result.value;
  } catch (err) {
    console.error("[Template Parse] DOCX parsing failed:", err);
    throw new Error("Failed to parse DOCX file");
  }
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

      if (file.name.endsWith(".pdf")) {
        content = await parsePdf(buffer);
      } else if (file.name.endsWith(".docx")) {
        content = await parseDocx(buffer);
      } else if (file.name.endsWith(".txt") || file.name.endsWith(".md")) {
        content = new TextDecoder().decode(buffer);
      } else {
        return new Response(
          JSON.stringify({
            error: "Unsupported file format. Use PDF, DOCX, TXT, or MD.",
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

      return new Response(
        JSON.stringify({
          success: true,
          content: content.trim(),
          filename: file.name,
          size: file.size,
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
