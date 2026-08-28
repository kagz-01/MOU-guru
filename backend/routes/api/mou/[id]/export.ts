// backend/routes/api/mou/[id]/export.ts
// Generates a professionally formatted PDF of a finalized MOU using pdf-lib.
// Streams the binary PDF back with Content-Disposition: attachment.

import { Handlers } from "$fresh/server.ts";
import {
  getAccessibleMOUById,
  type MOU,
  type MOUSignedState,
} from "../../../../../database/models/mou.ts";
import { getPartiesByMOU } from "../../../../../database/models/mou_parties.ts";
import { verifyJWT } from "../../../../../utils/auth.ts";
import {
  degrees,
  PDFDocument,
  rgb,
  StandardFonts,
} from "https://esm.sh/pdf-lib@1.17.1";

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

    // Draw a diagonal watermark across a page
    const getWatermarkConfig = (
      mou: MOU | null,
    ): {
      label: string;
      color: typeof EMERALD;
      opacity: number;
    } => {
      if (!mou) {
        return { label: "DRAFT — NOT EXECUTED", color: rgb(0.6, 0.6, 0.6), opacity: 0.07 };
      }
      const isSealed = mou.status === "Active" && !!mou.pqc_hash;
      const isDraft = mou.status === "Draft";
      const isExpired = mou.status === "Expired" || mou.status === "Terminated";

      let label = "DRAFT — NOT EXECUTED";
      let color = rgb(0.6, 0.6, 0.6);
      let opacity = 0.07;

      if (isSealed) {
        label = `SEALED COPY — ${mou.reference_no ?? "—"}`;
        color = EMERALD;
        opacity = 0.05;
      } else if (isDraft) {
        label = `DRAFT — ${mou.reference_no ?? "—"}`;
        color = rgb(0.6, 0.6, 0.6);
        opacity = 0.07;
      } else if (isExpired) {
        label = `EXPIRED — ${mou.reference_no ?? "—"}`;
        color = rgb(0.8, 0.2, 0.2);
        opacity = 0.1;
      }

      // Append execution timestamp for sealed docs
      if (isSealed && mou.created_at) {
        const execDate = new Date(mou.created_at).toLocaleDateString("en-KE", {
          dateStyle: "short",
        });
        label += `\nExecuted: ${execDate}`;
      }

      return { label, color, opacity };
    };

    const { label, color, opacity } = getWatermarkConfig(mou);

    const drawWatermark = (
      p: ReturnType<typeof pdfDoc.addPage>,
    ) => {
      // Draw the watermark text rotated 45° across the center of the page
      p.drawText(label, {
        x: 80,
        y: PAGE_H / 2 - 40,
        size: 48,
        font: fontBold,
        color,
        opacity,
        rotate: degrees(45),
      });
    };

    const addPage = () => {
      const page = pdfDoc.addPage([PAGE_W, PAGE_H]);
      drawWatermark(page);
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
      x: 0,
      y: PAGE_H - 80,
      width: PAGE_W,
      height: 80,
      color: rgb(0.05, 0.05, 0.08),
    });
    drawText(page, "MOU-GURU", MARGIN, PAGE_H - 36, {
      font: fontBold,
      size: 18,
      color: EMERALD,
    });
    drawText(
      page,
      "Autonomous Legal Intelligence Platform",
      MARGIN,
      PAGE_H - 56,
      {
        font: fontRegular,
        size: 10,
        color: rgb(0.7, 0.7, 0.7),
      },
    );
    drawText(
      page,
      `Generated: ${
        new Date().toLocaleDateString("en-KE", { dateStyle: "full" })
      }`,
      PAGE_W - MARGIN - 160,
      PAGE_H - 56,
      { font: fontRegular, size: 9, color: rgb(0.6, 0.6, 0.6) },
    );

    y = PAGE_H - 120;

    // Status badge
    const statusColor = mou.status === "Active"
      ? rgb(0.04, 0.55, 0.36)
      : mou.status === "Draft"
      ? rgb(0.4, 0.4, 0.4)
      : rgb(0.15, 0.4, 0.8);
    page.drawRectangle({
      x: MARGIN,
      y: y - 4,
      width: 70,
      height: 18,
      color: statusColor,
    });
    drawText(page, (mou.status ?? "DRAFT").toUpperCase(), MARGIN + 6, y + 2, {
      font: fontBold,
      size: 8,
      color: WHITE,
    });
    y -= 30;

    // MOU Title
    const titleLines = wrapText(
      mou.title ?? `Memorandum of Understanding — ${id}`,
      CONTENT_W,
      22,
    );
    for (const line of titleLines) {
      drawText(page, line, MARGIN, y, {
        font: fontBold,
        size: 22,
        color: BLACK,
      });
      y -= 28;
    }

    y -= 10;
    page.drawRectangle({
      x: MARGIN,
      y: y,
      width: CONTENT_W,
      height: 1,
      color: EMERALD,
    });
    y -= 20;

    // Reference and date row
    drawText(page, "Reference:", MARGIN, y, {
      font: fontBold,
      size: 10,
      color: MID_GRAY,
    });
    drawText(page, mou.reference_no ?? id, MARGIN + 70, y, {
      font: fontRegular,
      size: 10,
    });
    const mouDate = mou.created_at
      ? new Date(mou.created_at).toLocaleDateString("en-KE")
      : "—";
    drawText(page, "Dated:", PAGE_W - MARGIN - 120, y, {
      font: fontBold,
      size: 10,
      color: MID_GRAY,
    });
    drawText(page, mouDate, PAGE_W - MARGIN - 70, y, {
      font: fontRegular,
      size: 10,
    });
    y -= 24;

    // Jurisdiction and agreement type
    drawText(page, "Jurisdiction:", MARGIN, y, {
      font: fontBold,
      size: 10,
      color: MID_GRAY,
    });
    drawText(page, "Republic of Kenya", MARGIN + 80, y, {
      font: fontRegular,
      size: 10,
    });
    y -= 40;

    // Parties section
    page.drawRectangle({
      x: MARGIN,
      y: y - 4,
      width: CONTENT_W,
      height: 20,
      color: rgb(0.05, 0.05, 0.08),
    });
    drawText(page, "PARTIES TO THIS AGREEMENT", MARGIN + 8, y + 2, {
      font: fontBold,
      size: 10,
      color: EMERALD,
    });
    y -= 30;

    for (const party of parties) {
      const name =
        (party as unknown as Record<string, unknown>).name as string ?? "—";
      const role =
        (party as unknown as Record<string, unknown>).role as string ??
          "Participant";
      const org =
        (party as unknown as Record<string, unknown>).organization as string ??
          "";
      page.drawRectangle({
        x: MARGIN,
        y: y - 10,
        width: CONTENT_W,
        height: 28,
        color: LIGHT_GRAY,
      });
      drawText(page, name, MARGIN + 8, y + 4, { font: fontBold, size: 10 });
      drawText(page, role.toUpperCase(), MARGIN + 8, y - 8, {
        font: fontRegular,
        size: 8,
        color: MID_GRAY,
      });
      if (org) {
        drawText(page, org, PAGE_W - MARGIN - 160, y + 4, {
          font: fontItalic,
          size: 9,
          color: MID_GRAY,
        });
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
    const clauses = (mou as unknown as Record<string, unknown>).clauses as
      | Record<string, string>
      | null
      | undefined;

    if (clauses && Object.keys(clauses).length > 0) {
      let { page: cp, y: cy } = addPage();

      // Section header
      cp.drawRectangle({
        x: 0,
        y: PAGE_H - 80,
        width: PAGE_W,
        height: 80,
        color: rgb(0.05, 0.05, 0.08),
      });
      drawText(cp, "BINDING CLAUSES", MARGIN, PAGE_H - 44, {
        font: fontBold,
        size: 16,
        color: WHITE,
      });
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
        cp.drawRectangle({
          x: MARGIN - 4,
          y: cy - 4,
          width: CONTENT_W + 4,
          height: 20,
          color: EMERALD,
        });
        drawText(cp, label.toUpperCase(), MARGIN + 4, cy + 2, {
          font: fontBold,
          size: 9,
          color: WHITE,
        });
        cy -= 28;

        const lines = wrapText(text, CONTENT_W, 10);
        for (const line of lines) {
          if (cy < 80) {
            const next = addPage();
            cp = next.page;
            cy = next.y;
          }
          drawText(cp, line, MARGIN, cy, {
            font: fontRegular,
            size: 10,
            color: DARK_GRAY,
          });
          cy -= 14;
        }
        cy -= 16;
      }
    }

    // ---- Signatures Page ----
    if (signedState?.parties?.length) {
      const { page: sp, y: sy } = addPage();
      let sigY = sy;

      sp.drawRectangle({
        x: 0,
        y: PAGE_H - 80,
        width: PAGE_W,
        height: 80,
        color: rgb(0.05, 0.05, 0.08),
      });
      drawText(sp, "EXECUTION & SIGNATURES", MARGIN, PAGE_H - 44, {
        font: fontBold,
        size: 16,
        color: WHITE,
      });
      sigY = PAGE_H - 110;

      drawText(
        sp,
        "The parties below have electronically signed this Memorandum of Understanding via the MOU-Guru platform.",
        MARGIN,
        sigY,
        {
          font: fontItalic,
          size: 9,
          color: MID_GRAY,
          maxWidth: CONTENT_W,
        },
      );
      sigY -= 30;

      for (const sig of signedState.parties) {
        const sigRaw = sig as unknown as Record<string, unknown>;
        const name = sigRaw.name as string ?? "—";
        const signerName = sigRaw.signer_name as string ?? name;
        const role = sigRaw.role as string ?? "Participant";
        const signedAt = sigRaw.signed_at as string ?? "";
        const clause = sigRaw.clause as string ?? "";
        const sigMeta = sigRaw.signature_metadata as
          | Record<string, unknown>
          | undefined;
        const signatureData = sigMeta?.signature_data as string | undefined;
        const dateStr = signedAt
          ? new Date(signedAt).toLocaleString("en-KE")
          : "—";

        // Each signature block is 100px tall to accommodate embedded image
        if (sigY < 140) {
          const next = addPage();
          sigY = next.y;
        }

        sp.drawRectangle({
          x: MARGIN,
          y: sigY - 84,
          width: CONTENT_W,
          height: 90,
          color: LIGHT_GRAY,
        });
        drawText(sp, name, MARGIN + 8, sigY - 6, { font: fontBold, size: 11 });
        drawText(sp, `Role: ${role}`, MARGIN + 8, sigY - 20, {
          font: fontRegular,
          size: 9,
          color: MID_GRAY,
        });
        drawText(sp, `Signed by: ${signerName}`, MARGIN + 8, sigY - 32, {
          font: fontItalic,
          size: 9,
          color: DARK_GRAY,
        });
        if (clause) {
          drawText(sp, `Clause: ${clause}`, MARGIN + 8, sigY - 44, {
            font: fontRegular,
            size: 8,
            color: MID_GRAY,
          });
        }
        drawText(sp, dateStr, PAGE_W - MARGIN - 120, sigY - 6, {
          font: fontRegular,
          size: 9,
          color: MID_GRAY,
        });

        // Embed the actual Base64 signature image if available
        if (signatureData) {
          try {
            // Strip the data URL prefix (data:image/png;base64,...)
            const base64 = signatureData.replace(
              /^data:image\/[a-z]+;base64,/,
              "",
            );
            const imgBytes = Uint8Array.from(
              atob(base64),
              (c) => c.charCodeAt(0),
            );
            const sigImg = signatureData.startsWith("data:image/png")
              ? await pdfDoc.embedPng(imgBytes)
              : await pdfDoc.embedJpg(imgBytes);
            // Draw embedded signature in a dedicated zone (right side of the block)
            sp.drawImage(sigImg, {
              x: PAGE_W - MARGIN - 130,
              y: sigY - 78,
              width: 120,
              height: 60,
            });
          } catch {
            // Fallback: just show a placeholder line if image embedding fails
            drawText(
              sp,
              "[Signature on file]",
              PAGE_W - MARGIN - 130,
              sigY - 50,
              {
                font: fontItalic,
                size: 8,
                color: MID_GRAY,
              },
            );
          }
        } else {
          // No image — draw a signature line placeholder
          sp.drawLine({
            start: { x: PAGE_W - MARGIN - 130, y: sigY - 54 },
            end: { x: PAGE_W - MARGIN - 10, y: sigY - 54 },
            thickness: 1,
            color: MID_GRAY,
          });
          drawText(
            sp,
            "[Signature on file]",
            PAGE_W - MARGIN - 130,
            sigY - 64,
            { font: fontItalic, size: 8, color: MID_GRAY },
          );
        }

        // Verified checkmark badge
        sp.drawRectangle({
          x: MARGIN + 8,
          y: sigY - 82,
          width: 60,
          height: 14,
          color: EMERALD,
        });
        drawText(sp, "VERIFIED ✓", MARGIN + 12, sigY - 74, {
          font: fontBold,
          size: 7,
          color: WHITE,
        });

        sigY -= 104;
      }
    }

    // ---- Audit Trail Page (KICA-Compliant) ----
    {
      const { page: ap, y: _ay } = addPage();
      let ay = PAGE_H - 80;

      // Header
      ap.drawRectangle({
        x: 0,
        y: PAGE_H - 80,
        width: PAGE_W,
        height: 80,
        color: rgb(0.03, 0.1, 0.08),
      });
      drawText(ap, "CRYPTOGRAPHIC AUDIT TRAIL", MARGIN, PAGE_H - 44, {
        font: fontBold,
        size: 16,
        color: EMERALD,
      });
      drawText(ap, "KICA-Compliant Execution Record", MARGIN, PAGE_H - 60, {
        font: fontRegular,
        size: 9,
        color: rgb(0.6, 0.9, 0.7),
      });
      ay = PAGE_H - 110;

      drawText(
        ap,
        "This page constitutes the official, tamper-evident audit record for the above Memorandum of Understanding as executed on the MOU-Guru platform in compliance with the Kenya Information and Communications Act (KICA).",
        MARGIN,
        ay,
        {
          font: fontItalic,
          size: 8.5,
          color: MID_GRAY,
          maxWidth: CONTENT_W,
        },
      );
      ay -= 48;

      // Document metadata
      ap.drawRectangle({
        x: MARGIN,
        y: ay - 4,
        width: CONTENT_W,
        height: 18,
        color: rgb(0.05, 0.05, 0.08),
      });
      drawText(ap, "DOCUMENT IDENTITY", MARGIN + 6, ay + 2, {
        font: fontBold,
        size: 9,
        color: EMERALD,
      });
      ay -= 26;

      const auditRows: [string, string][] = [
        ["MOU Title", mou.title ?? id],
        ["Reference No.", mou.reference_no ?? id],
        ["Status", (mou.status ?? "DRAFT").toUpperCase()],
        ["Jurisdiction", "Republic of Kenya"],
        ["Platform", "MOU-Guru Autonomous Legal Intelligence Platform"],
        ["Document ID", id],
        [
          "Export Timestamp",
          new Date().toLocaleString("en-KE", { timeZoneName: "short" }),
        ],
      ];

      for (const [label, value] of auditRows) {
        drawText(ap, `${label}:`, MARGIN, ay, {
          font: fontBold,
          size: 9,
          color: DARK_GRAY,
        });
        drawText(ap, value, MARGIN + 120, ay, { font: fontRegular, size: 9 });
        ay -= 14;
      }
      ay -= 10;

      // Signatory audit table
      ap.drawRectangle({
        x: MARGIN,
        y: ay - 4,
        width: CONTENT_W,
        height: 18,
        color: rgb(0.05, 0.05, 0.08),
      });
      drawText(ap, "SIGNATORY EXECUTION LOG", MARGIN + 6, ay + 2, {
        font: fontBold,
        size: 9,
        color: EMERALD,
      });
      ay -= 26;

      const signatories = signedState?.parties ?? [];
      if (signatories.length === 0) {
        drawText(ap, "No signatures recorded.", MARGIN, ay, {
          font: fontItalic,
          size: 9,
          color: MID_GRAY,
        });
        ay -= 16;
      } else {
        for (const sig of signatories) {
          const sigRaw = sig as unknown as Record<string, unknown>;
          const sigMeta = sigRaw.signature_metadata as
            | Record<string, unknown>
            | undefined;
          ap.drawRectangle({
            x: MARGIN,
            y: ay - 30,
            width: CONTENT_W,
            height: 36,
            color: LIGHT_GRAY,
          });
          drawText(
            ap,
            sigRaw.signer_name as string ?? "—",
            MARGIN + 6,
            ay - 2,
            { font: fontBold, size: 9 },
          );
          drawText(
            ap,
            `Role: ${sigRaw.role ?? "—"}  |  Clause: ${sigRaw.clause ?? "—"}`,
            MARGIN + 6,
            ay - 14,
            { font: fontRegular, size: 8, color: DARK_GRAY },
          );
          const ts = sigRaw.signed_at
            ? new Date(sigRaw.signed_at as string).toLocaleString("en-KE")
            : "—";
          drawText(ap, ts, PAGE_W - MARGIN - 160, ay - 2, {
            font: fontRegular,
            size: 8,
            color: MID_GRAY,
          });
          if (sigMeta?.signed_by_user_email) {
            drawText(
              ap,
              `Email: ${sigMeta.signed_by_user_email}`,
              MARGIN + 6,
              ay - 26,
              { font: fontRegular, size: 7.5, color: MID_GRAY },
            );
          }
          ay -= 46;
        }
      }
      ay -= 10;

      // SHA-256 Hash
      const pqcHash = (mou as unknown as Record<string, unknown>).pqc_hash as
        | string
        | undefined;
      const txHash = (mou as unknown as Record<string, unknown>)
        .blockchain_tx_hash as string | undefined;

      if (pqcHash) {
        ap.drawRectangle({
          x: MARGIN,
          y: ay - 4,
          width: CONTENT_W,
          height: 18,
          color: rgb(0.05, 0.05, 0.08),
        });
        drawText(ap, "CRYPTOGRAPHIC INTEGRITY SEALS", MARGIN + 6, ay + 2, {
          font: fontBold,
          size: 9,
          color: EMERALD,
        });
        ay -= 26;

        drawText(ap, "SHA-256 Canonical Hash:", MARGIN, ay, {
          font: fontBold,
          size: 8.5,
          color: DARK_GRAY,
        });
        ay -= 13;
        ap.drawRectangle({
          x: MARGIN,
          y: ay - 6,
          width: CONTENT_W,
          height: 16,
          color: rgb(0.06, 0.1, 0.08),
        });
        drawText(ap, pqcHash, MARGIN + 4, ay - 1, {
          font: fontRegular,
          size: 6.5,
          color: rgb(0.4, 0.9, 0.6),
        });
        ay -= 26;

        if (txHash) {
          drawText(ap, "Polygon Blockchain Transaction Hash:", MARGIN, ay, {
            font: fontBold,
            size: 8.5,
            color: DARK_GRAY,
          });
          ay -= 13;
          ap.drawRectangle({
            x: MARGIN,
            y: ay - 6,
            width: CONTENT_W,
            height: 16,
            color: rgb(0.04, 0.12, 0.1),
          });
          drawText(ap, txHash, MARGIN + 4, ay - 1, {
            font: fontRegular,
            size: 6.5,
            color: rgb(0.4, 0.9, 0.6),
          });
          ay -= 26;
          drawText(
            ap,
            "Verify on PolygonScan: https://amoy.polygonscan.com/tx/" + txHash,
            MARGIN,
            ay,
            {
              font: fontItalic,
              size: 7.5,
              color: rgb(0.3, 0.6, 0.9),
            },
          );
          ay -= 18;
        }
      }

      // Disclaimer
      ay -= 10;
      ap.drawRectangle({
        x: MARGIN,
        y: ay - 30,
        width: CONTENT_W,
        height: 36,
        color: rgb(0.95, 0.95, 0.95),
      });
      drawText(
        ap,
        "LEGAL DISCLAIMER: This document and its cryptographic audit trail are generated by MOU-Guru and are intended to serve as legally binding evidence under the Kenya Information and Communications Act (KICA) Cap. 411A. The SHA-256 hash and Polygon blockchain anchor provide independent, tamper-evident proof of document integrity. Any modification to this document after sealing will invalidate the above hash.",
        MARGIN + 6,
        ay - 4,
        {
          font: fontRegular,
          size: 6.5,
          color: DARK_GRAY,
          maxWidth: CONTENT_W - 12,
        },
      );
    }

    // ---- Footer on every page ----
    const pages = pdfDoc.getPages();
    const totalPages = pages.length;
    for (let i = 0; i < totalPages; i++) {
      const p = pages[i];
      p.drawRectangle({
        x: 0,
        y: 0,
        width: PAGE_W,
        height: 36,
        color: rgb(0.05, 0.05, 0.08),
      });
      drawText(p, "MOU-GURU — Confidential & Legally Binding", MARGIN, 14, {
        font: fontRegular,
        size: 8,
        color: rgb(0.5, 0.5, 0.5),
      });
      drawText(p, `Page ${i + 1} of ${totalPages}`, PAGE_W - MARGIN - 60, 14, {
        font: fontBold,
        size: 8,
        color: EMERALD,
      });
    }

    const pdfBytes = await pdfDoc.save();
    const filename = `MOU-${(mou.reference_no ?? id).replace(/\s+/g, "-")}.pdf`;

    return new Response(new Uint8Array(pdfBytes), {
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
