// backend/islands/MOUDownloader.tsx
// Client-side PDF generation with cryptographic e-Stamp watermark

import { useRef, useState } from "preact/hooks";

type SignedParty = {
  party_id: number | string;
  signer_name: string;
  signed_at: string;
  role: string;
  name: string;
  status: string;
  clause?: string;
  signature_metadata?: Record<string, unknown> | null;
};

interface MOUDownloaderProps {
  mouId: string;
  pqcHash: string | null;
  blockchainTxHash: string | null;
  signedParties: SignedParty[];
}

export default function MOUDownloader({
  mouId,
  pqcHash,
  blockchainTxHash,
  signedParties,
}: MOUDownloaderProps) {
  const [isDownloading, setIsDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pdfRef = useRef<HTMLDivElement>(null);

  const handleDownload = async () => {
    if (isDownloading || !pdfRef.current) return;
    setIsDownloading(true);
    setError(null);
    try {
      // Dynamic imports so these large libs don't bloat the initial bundle
      const [{ default: html2canvas }, { jsPDF }] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const renderCanvas = html2canvas as unknown as (
        el: HTMLElement,
        opts?: Record<string, unknown>,
      ) => Promise<HTMLCanvasElement>;

      const element = pdfRef.current;
      element.style.display = "block";

      const canvas = await renderCanvas(element, {
        scale: 2,
        useCORS: true,
        logging: false,
        backgroundColor: "#ffffff",
      });

      element.style.display = "none";

      const pdf = new jsPDF("p", "mm", "a4");
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
      const imgData = canvas.toDataURL("image/jpeg", 0.95);

      pdf.addImage(imgData, "JPEG", 0, 0, pdfWidth, pdfHeight);
      pdf.save(`MOU_${mouId}_Sealed.pdf`);
    } catch (err) {
      console.error("PDF generation failed:", err);
      setError("PDF generation failed. Please try again.");
    } finally {
      setIsDownloading(false);
    }
  };

  const sealedAt = new Date().toLocaleString("en-KE", {
    dateStyle: "long",
    timeStyle: "short",
  });

  // Group parties per unique party to avoid duplicates in signature display
  const uniqueParties = Object.values(
    signedParties.reduce<Record<string, SignedParty>>((acc, p) => {
      acc[String(p.party_id)] = p;
      return acc;
    }, {}),
  );

  return (
    <div class="flex flex-col gap-3">
      <button
        type="button"
        onClick={handleDownload}
        disabled={isDownloading}
        class="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold rounded-xl shadow transition-all disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isDownloading
          ? (
            <>
              <svg
                class="animate-spin h-4 w-4 text-white"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  class="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  stroke-width="4"
                >
                </circle>
                <path
                  class="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                >
                </path>
              </svg>
              Generating PDF…
            </>
          )
          : (
            <>
              <svg
                xmlns="http://www.w3.org/2000/svg"
                class="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  stroke-linecap="round"
                  stroke-linejoin="round"
                  stroke-width="2"
                  d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"
                />
              </svg>
              Download e-Stamped PDF
            </>
          )}
      </button>
      {error && <p class="text-xs text-rose-400">{error}</p>}

      {/* ─── Hidden DOM rendered to canvas for PDF ─── */}
      <div
        ref={pdfRef}
        style={{
          display: "none",
          position: "absolute",
          top: "-9999px",
          left: "-9999px",
          width: "794px", // ~A4 width at 96dpi
          minHeight: "1123px",
          backgroundColor: "#ffffff",
          color: "#111827",
          fontFamily: "'Times New Roman', Times, serif",
          padding: "60px",
          boxSizing: "border-box",
        }}
      >
        {/* Header */}
        <div style={{ textAlign: "center", marginBottom: "40px" }}>
          <div
            style={{
              fontSize: "10px",
              fontWeight: "bold",
              letterSpacing: "4px",
              color: "#374151",
              marginBottom: "8px",
            }}
          >
            MEMORANDUM OF UNDERSTANDING
          </div>
          <div style={{ fontSize: "8px", color: "#6b7280" }}>
            MOU-Guru Digital Agreement Platform · Nairobi, Kenya
          </div>
          <div
            style={{
              margin: "16px auto",
              width: "60px",
              height: "2px",
              backgroundColor: "#1d4ed8",
            }}
          />
        </div>

        {/* Signatures block */}
        <div
          style={{
            marginTop: "48px",
            paddingTop: "24px",
            borderTop: "1px solid #e5e7eb",
          }}
        >
          <div
            style={{
              fontSize: "9px",
              fontWeight: "bold",
              letterSpacing: "3px",
              color: "#374151",
              marginBottom: "24px",
            }}
          >
            EXECUTED SIGNATURES
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: "40px",
            }}
          >
            {uniqueParties.map((party) => (
              <div
                key={String(party.party_id)}
                style={{
                  paddingBottom: "16px",
                  borderBottom: "1px dashed #d1d5db",
                }}
              >
                {party.signature_metadata?.signature_data
                  ? (
                    <img
                      src={party.signature_metadata.signature_data as string}
                      alt="Signature"
                      style={{
                        height: "64px",
                        maxWidth: "200px",
                        objectFit: "contain",
                        marginBottom: "8px",
                      }}
                    />
                  )
                  : (
                    <div
                      style={{
                        height: "64px",
                        borderBottom: "1px dashed #9ca3af",
                        marginBottom: "8px",
                        display: "flex",
                        alignItems: "flex-end",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "8px",
                          color: "#9ca3af",
                          fontStyle: "italic",
                        }}
                      >
                        {party.signer_name || "Signed Electronically"}
                      </span>
                    </div>
                  )}
                <div style={{ fontSize: "9px", fontWeight: "bold" }}>
                  {party.name}
                </div>
                <div style={{ fontSize: "8px", color: "#6b7280" }}>
                  {party.role}
                </div>
                <div
                  style={{
                    fontSize: "7px",
                    color: "#9ca3af",
                    marginTop: "4px",
                  }}
                >
                  Signed: {new Date(party.signed_at).toLocaleString("en-KE")}
                </div>
                {party.clause && (
                  <div style={{ fontSize: "7px", color: "#9ca3af" }}>
                    Clause: {party.clause}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* ─── e-Stamp Watermark Footer ─── */}
        <div
          style={{
            marginTop: "48px",
            padding: "20px 24px",
            border: "2px solid #1d4ed8",
            borderRadius: "8px",
            backgroundColor: "#eff6ff",
          }}
        >
          <div
            style={{ display: "flex", alignItems: "flex-start", gap: "16px" }}
          >
            {/* Shield icon (SVG inline) */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="36"
              height="36"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#1d4ed8"
              stroke-width="2"
              stroke-linecap="round"
              stroke-linejoin="round"
            >
              <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              <path d="M9 12l2 2 4-4" />
            </svg>
            <div style={{ flex: 1 }}>
              <div
                style={{
                  fontSize: "9px",
                  fontWeight: "bold",
                  letterSpacing: "3px",
                  color: "#1d4ed8",
                  marginBottom: "6px",
                }}
              >
                SECURED BY MOU-GURU BLOCKCHAIN REGISTRY
              </div>
              <div
                style={{
                  fontSize: "7px",
                  color: "#374151",
                  lineHeight: "1.6",
                  marginBottom: "12px",
                }}
              >
                This document is cryptographically sealed. Any modification to
                the text, parties, or signatures after this seal will invalidate
                the cryptographic hash and be detectable. Finalized on:{" "}
                {sealedAt}
              </div>
              <div
                style={{
                  backgroundColor: "#dbeafe",
                  borderRadius: "4px",
                  padding: "10px",
                  fontFamily: "monospace",
                  fontSize: "7px",
                  wordBreak: "break-all",
                  color: "#1e3a5f",
                  lineHeight: "1.8",
                }}
              >
                <div>
                  <strong>PQC Seal Hash:</strong>
                  {pqcHash ?? "PENDING — Finalize to generate seal"}
                </div>
                {blockchainTxHash && (
                  <div style={{ marginTop: "4px" }}>
                    <strong>Polygon Blockchain TX:</strong>
                    {blockchainTxHash}
                  </div>
                )}
                <div style={{ marginTop: "4px" }}>
                  <strong>MOU ID:</strong>
                  {mouId}
                </div>
              </div>
              <div
                style={{ marginTop: "8px", fontSize: "7px", color: "#6b7280" }}
              >
                Verify at: https://mouguru.app/verify/{mouId}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
