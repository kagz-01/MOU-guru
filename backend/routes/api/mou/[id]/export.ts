// backend/routes/api/mou/[id]/export.ts
// Generates a professionally formatted PDF of a finalized MOU using pdf-lib.
// Streams the binary PDF back with Content-Disposition: attachment.

import { Handlers } from "$fresh/server.ts";
import {
  getAccessibleMOUById,
  type MOUSignedState,
} from "../../../../../database/models/mou.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import { PDFDocument, rgb, StandardFonts } from "https://esm.sh/pdf-lib@1.17.1";

const EMERALD = rgb(0.047, 0.616, 0.467);
const BLACK = rgb(0, 0, 0);
const DARK_GRAY = rgb(0.2, 0.2, 0.2);
const MID_GRAY = rgb(0.45, 0.45, 0.45);
const LIGHT_GRAY = rgb(0.92, 0.92, 0.92);
const WHITE = rgb(1, 1, 1);

function wrapText(text: string, maxWidth: number, fontSize: number): string[] {
  const words = text.split(" ");
  const lines: string[] = [];
  let current = "";
  const avgCharWidth = fontSize * 0.5;
  const charsPerLine = Math.floor(maxWidth / avgCharWidth);

  for (const word of words) {
    if ((current + " " + word).trim().length <= charsPerLine) {
      current = (current + " " + word).trim();
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export const handler: Handlers = {
  async GET(req, ctx) {
    const { id } = ctx.params;
    const url = new URL(req.url);

    // Auth — accept JWT from cookie or query token
    const cookieHeader = req.headers.get("cookie") ?? "";
    const cookieToken = cookieHeader.match(/auth_token=([^;]+)/)?.[1] ?? "";
    const queryToken = url.searchParams.get("token") ?? "";
    const token = cookieToken || queryToken;

    let tenantId = "";
    try {
      if (token) {
        const user = await verifyJWT(token) as unknown as {
          tenant_id?: string;
        };
        tenantId = user?.tenant_id ?? "";
      }
    } catch {
      // Allow unauthenticated for public MOUs (tenant_id stays empty)
    }

    const mou = await getAccessibleMOUById(id, tenantId).catch(() => null);
    if (!mou) {
      return new Response(JSON.stringify({ error: "MOU not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" },
      });
    }

    const parties = await getPartiesByMOU(id).catch(() => []);
    const signedState = mou.signed_state as MOUSignedState | null | undefined;

    // ---- Build PDF ----
    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle(mou.title ?? `MOU-${id}`);
    pdfDoc.setAuthor("MOU-Guru Platform");
    pdfDoc.setSubject("Memorandum of Understanding");
    pdfDoc.setKeywords(["MOU", "Kenya", "Legal", "Agreement"]);
    pdfDoc.setCreator("MOU-Guru v1.0");
    pdfDoc.setCreationDate(new Date());

    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontRegular = await pdfDoc.embedFont(StandardFonts.Helvetica);
    const fontItalic = await pdfDoc.embedFont(StandardFonts.HelveticaOblique);

    const PAGE_W = 595;
    const PAGE_H = 842;
    const MARGIN = 56;
    const CONTENT_W = PAGE_W - MARGIN * 2;

    const addPage = () => {
      const page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      return { page, y: PAGE_H - MARGIN };
    };

    const drawText = (
      page: ReturnType<typeof pdfDoc.addPage>,
      text: string,
      x: number,
      y: number,
      opts: {
        font?: typeof fontBold;
        size?: number;
        color?: typeof BLACK;
        maxWidth?: number;
      } = {},
    ) => {
      const {
        font = fontRegular,
        size = 10,
        color = BLACK,
        maxWidth,
      } = opts;
      if (maxWidth) {
        const lines = wrapText(text, maxWidth, size);
        let lineY = y;
        for (const line of lines) {
          page.drawText(line, { x, y: lineY, font, size, color });
          lineY -= size + 4;
        }
        return y - ((lines.length - 1) * (size + 4));
      }
      page.drawText(text, { x, y, font, size, color });
      return y;
    };

    // ---- Cover Page ----
    let { page, y } = addPage();

    // Header stripe
    page.drawRectangle({
      x: 0, y: PAGE_H - 80, width: PAGE_W, height: 80,
      color: rgb(0.05, 0.05, 0.08),
    });
    drawText(page, "MOU-GURU", MARGIN, PAGE_H - 36, {
      font: fontBold, size: 18, color: EMERALD,
    });
    drawText(page, "Autonomous Legal Intelligence Platform", MARGIN, PAGE_H - 56, {
      font: fontRegular, size: 10, color: rgb(0.7, 0.7, 0.7),
    });
    drawText(
      page,
      `Generated: ${new Date().toLocaleDateString("en-KE", { dateStyle: "full" })}`,
      PAGE_W - MARGIN - 160, PAGE_H - 56,
      { font: fontRegular, size: 9, color: rgb(0.6, 0.6, 0.6) },
    );

    y = PAGE_H - 120;

    // Status badge
    const statusColor = mou.status === "Active"
      ? rgb(0.04, 0.55, 0.36)
      : mou.status === "Draft"
      ? rgb(0.4, 0.4, 0.4)
      : rgb(0.15, 0.4, 0.8);
    page.drawRectangle({ x: MARGIN, y: y - 4, width: 70, height: 18, color: statusColor });
    drawText(page, (mou.status ?? "DRAFT").toUpperCase(), MARGIN + 6, y + 2, {
      font: fontBold, size: 8, color: WHITE,
    });
    y -= 30;

    // MOU Title
    const titleLines = wrapText(mou.title ?? `Memorandum of Understanding — ${id}`, CONTENT_W, 22);
    for (const line of titleLines) {
      drawText(page, line, MARGIN, y, { font: fontBold, size: 22, color: BLACK });
      y -= 28;
    }

    y -= 10;
    page.drawRectangle({ x: MARGIN, y: y, width: CONTENT_W, height: 1, color: EMERALD });
    y -= 20;

    // Reference and date row
    drawText(page, "Reference:", MARGIN, y, { font: fontBold, size: 10, color: MID_GRAY });
    drawText(page, mou.reference_no ?? id, MARGIN + 70, y, { font: fontRegular, size: 10 });
    const mouDate = mou.created_at ? new Date(mou.created_at).toLocaleDateString("en-KE") : "—";
    drawText(page, "Dated:", PAGE_W - MARGIN - 120, y, { font: fontBold, size: 10, color: MID_GRAY });
    drawText(page, mouDate, PAGE_W - MARGIN - 70, y, { font: fontRegular, size: 10 });
    y -= 24;

    // Jurisdiction and agreement type
    drawText(page, "Jurisdiction:", MARGIN, y, { font: fontBold, size: 10, color: MID_GRAY });
    drawText(page, "Republic of Kenya", MARGIN + 80, y, { font: fontRegular, size: 10 });
    y -= 40;

    // Parties section
    page.drawRectangle({ x: MARGIN, y: y - 4, width: CONTENT_W, height: 20, color: rgb(0.05, 0.05, 0.08) });
    drawText(page, "PARTIES TO THIS AGREEMENT", MARGIN + 8, y + 2, {
      font: fontBold, size: 10, color: EMERALD,
    });
    y -= 30;

    for (const party of parties) {
      const name = (party as unknown as Record<string, unknown>).name as string ?? "—";
      const role = (party as unknown as Record<string, unknown>).role as string ?? "Participant";
      const org = (party as unknown as Record<string, unknown>).organization as string ?? "";
      page.drawRectangle({ x: MARGIN, y: y - 10, width: CONTENT_W, height: 28, color: LIGHT_GRAY });
      drawText(page, name, MARGIN + 8, y + 4, { font: fontBold, size: 10 });
      drawText(page, role.toUpperCase(), MARGIN + 8, y - 8, { font: fontRegular, size: 8, color: MID_GRAY });
      if (org) {
        drawText(page, org, PAGE_W - MARGIN - 160, y + 4, { font: fontItalic, size: 9, color: MID_GRAY });
      }
      y -= 36;
    }

    // ---- Content Pages ----
    const clauseKeys = [
      { key: "description", label: "Strategic Overview & Intent" },
      { key: "governing_law", label: "Governing Law" },
      { key: "ip_terms", label: "Intellectual Property Terms" },
      { key: "renewal_terms", label: "Renewal & Extension Matrix" },
      { key: "termination_clause", label: "Termination Clause" },
    ];
    const clauses = mou.clauses as Record<string, string> | null | undefined;

    if (clauses && Object.keys(clauses).length > 0) {
      let { page: cp, y: cy } = addPage();

      // Section header
      cp.drawRectangle({ x: 0, y: PAGE_H - 80, width: PAGE_W, height: 80, color: rgb(0.05, 0.05, 0.08) });
      drawText(cp, "BINDING CLAUSES", MARGIN, PAGE_H - 44, { font: fontBold, size: 16, color: WHITE });
      cy = PAGE_H - 110;

      for (const { key, label } of clauseKeys) {
        const text = clauses[key];
        if (!text) continue;

        if (cy < 150) {
          const next = addPage();
          cp = next.page;
          cy = next.y;
        }

        // Clause label bar
        cp.drawRectangle({ x: MARGIN - 4, y: cy - 4, width: CONTENT_W + 4, height: 20, color: EMERALD });
        drawText(cp, label.toUpperCase(), MARGIN + 4, cy + 2, { font: fontBold, size: 9, color: WHITE });
        cy -= 28;

        const lines = wrapText(text, CONTENT_W, 10);
        for (const line of lines) {
          if (cy < 80) {
            const next = addPage();
            cp = next.page;
            cy = next.y;
          }
          drawText(cp, line, MARGIN, cy, { font: fontRegular, size: 10, color: DARK_GRAY });
          cy -= 14;
        }
        cy -= 16;
      }
    }

    // ---- Signatures Page ----
    if (signedState?.parties?.length) {
      const { page: sp, y: sy } = addPage();
      let sigY = sy;

      sp.drawRectangle({ x: 0, y: PAGE_H - 80, width: PAGE_W, height: 80, color: rgb(0.05, 0.05, 0.08) });
      drawText(sp, "EXECUTION & SIGNATURES", MARGIN, PAGE_H - 44, { font: fontBold, size: 16, color: WHITE });
      sigY = PAGE_H - 110;

      drawText(sp, "The parties below have electronically signed this Memorandum of Understanding via the MOU-Guru platform.", MARGIN, sigY, {
        font: fontItalic, size: 9, color: MID_GRAY, maxWidth: CONTENT_W,
      });
      sigY -= 30;

      for (const sig of signedState.parties) {
        const name = (sig as unknown as Record<string, unknown>).name as string ?? "—";
        const signerName = (sig as unknown as Record<string, unknown>).signer_name as string ?? name;
        const role = (sig as unknown as Record<string, unknown>).role as string ?? "Participant";
        const signedAt = (sig as unknown as Record<string, unknown>).signed_at as string ?? "";
        const clause = (sig as unknown as Record<string, unknown>).clause as string ?? "";
        const dateStr = signedAt ? new Date(signedAt).toLocaleString("en-KE") : "—";

        if (sigY < 120) break; // Safety

        sp.drawRectangle({ x: MARGIN, y: sigY - 54, width: CONTENT_W, height: 60, color: LIGHT_GRAY });
        drawText(sp, name, MARGIN + 8, sigY - 6, { font: fontBold, size: 11 });
        drawText(sp, `Role: ${role}`, MARGIN + 8, sigY - 20, { font: fontRegular, size: 9, color: MID_GRAY });
        drawText(sp, `Signed by: ${signerName}`, MARGIN + 8, sigY - 34, { font: fontItalic, size: 9, color: DARK_GRAY });
        if (clause) {
          drawText(sp, `Clause: ${clause}`, MARGIN + 8, sigY - 46, { font: fontRegular, size: 8, color: MID_GRAY });
        }
        drawText(sp, dateStr, PAGE_W - MARGIN - 120, sigY - 6, { font: fontRegular, size: 9, color: MID_GRAY });

        // Checkmark
        sp.drawRectangle({ x: PAGE_W - MARGIN - 18, y: sigY - 24, width: 14, height: 14, color: EMERALD });
        drawText(sp, "✓", PAGE_W - MARGIN - 15, sigY - 15, { font: fontBold, size: 10, color: WHITE });

        sigY -= 72;
      }

      // Blockchain hash if sealed
      const pqcSeal = mou.pqc_seal as Record<string, unknown> | null | undefined;
      if (pqcSeal?.signature) {
        sigY -= 10;
        sp.drawRectangle({ x: MARGIN, y: sigY - 30, width: CONTENT_W, height: 36, color: rgb(0.04, 0.15, 0.1) });
        drawText(sp, "🔒 BLOCKCHAIN INTEGRITY SEAL", MARGIN + 8, sigY - 4, { font: fontBold, size: 9, color: EMERALD });
        const sig = String(pqcSeal.signature).slice(0, 64) + "...";
        drawText(sp, sig, MARGIN + 8, sigY - 18, { font: fontRegular, size: 7, color: rgb(0.5, 0.9, 0.7) });
      }
    }

    // ---- Footer on every page ----
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;
    for (let i = 0; i < totalPages; i++) {
      const p = pages[i];
      p.drawRectangle({ x: 0, y: 0, width: PAGE_W, height: 36, color: rgb(0.05, 0.05, 0.08) });
      drawText(p, "MOU-GURU — Confidential & Legally Binding", MARGIN, 14, {
        font: fontRegular, size: 8, color: rgb(0.5, 0.5, 0.5),
      });
      drawText(p, `Page ${i + 1} of ${totalPages}`, PAGE_W - MARGIN - 60, 14, {
        font: fontBold, size: 8, color: EMERALD,
      });
    }

    const pdfBytes = await pdfDoc.save();
    const filename = `MOU-${(mou.reference_no ?? id).replace(/\s+/g, "-")}.pdf`;

    return new Response(pdfBytes, {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": pdfBytes.byteLength.toString(),
        "Cache-Control": "private, no-cache",
      },
    });
  },
};
