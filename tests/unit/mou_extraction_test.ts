import {
  assert,
  assertEquals,
} from "https://deno.land/std@0.216.0/assert/mod.ts";
import {
  deriveExtractionPayload,
  extractTextWithParser,
} from "../../backend/routes/api/mou/extract.ts";
import { buildLocalComplianceAnalysis } from "../../backend/routes/api/mou/analyze.ts";

Deno.test({
  name: "deriveExtractionPayload recognizes MOU-style documents",
  fn: () => {
    const payload = deriveExtractionPayload(
      "Partnership_MOU.docx",
      "Memorandum of Understanding between the parties regarding a strategic partnership, governance, confidentiality, governing law of Kenya, termination, and shared deliverables.",
    );

    assertEquals(payload.isLikelyMou, true);
    assertEquals(
      payload.title.includes("Partnership") || payload.title.includes("MOU"),
      true,
    );
    assertEquals(payload.governing_law, "Kenya");
    assert(payload.confidence >= 0.6);
  },
});

Deno.test({
  name: "deriveExtractionPayload warns on non-MOU documents",
  fn: () => {
    const payload = deriveExtractionPayload(
      "holiday-photo.png",
      "sunset beach vacation with friends and family",
    );

    assertEquals(payload.isLikelyMou, false);
    assert(
      payload.reviewMessage.includes("check") ||
        payload.reviewMessage.includes("MOU"),
    );
  },
});

Deno.test({
  name: "deriveExtractionPayload adds structured agreement hints",
  fn: () => {
    const payload = deriveExtractionPayload(
      "Partnership_MOU.docx",
      "Memorandum of Understanding between the parties. Governing law of Uganda. Termination and renewal terms are discussed. Intellectual property ownership will be agreed later.",
      { parser: "python-lightweight-parser", confidence: 0.92 },
    );

    assertEquals(payload.governing_law, "Uganda");
    assert(payload.termination_clause.includes("termination"));
    assert(payload.ip_terms.includes("intellectual property"));
    assert(payload.parser.includes("python"));
  },
});

Deno.test({
  name: "deriveExtractionPayload exposes richer structured hints",
  fn: () => {
    const payload = deriveExtractionPayload(
      "Partnership_MOU.docx",
      "Memorandum of Understanding between Acme Ltd and Bright Labs. Effective date 2025-02-10. Governing law of Uganda. The parties shall provide quarterly reports and comply with local laws.",
      {
        parser: "python-lightweight-parser",
        confidence: 0.95,
        structured: {
          party_names: ["Acme Ltd", "Bright Labs"],
          effective_date: "2025-02-10",
          obligation_hints: [
            "provide quarterly reports",
            "comply with local laws",
          ],
        },
      },
    );

    assertEquals(payload.party_names?.length, 2);
    assertEquals(payload.effective_date, "2025-02-10");
    assertEquals(payload.obligation_hints?.length, 2);
  },
});

Deno.test({
  name: "deriveExtractionPayload populates form-ready fields",
  fn: () => {
    const payload = deriveExtractionPayload(
      "Partnership_MOU.docx",
      "Memorandum of Understanding between Acme Ltd and Bright Labs. Governing law of Kenya. Confidentiality and termination terms are included.",
      {
        parser: "python-lightweight-parser",
        confidence: 0.95,
        structured: {
          party_names: ["Acme Ltd", "Bright Labs"],
          effective_date: "2025-02-10",
          obligation_hints: ["provide quarterly reports"],
        },
      },
    );

    assert(payload.reference_no.startsWith("MOU-"));
    assertEquals(payload.binding_metadata?.description, true);
    assertEquals(payload.binding_metadata?.governing_law, true);
    assertEquals(payload.binding_metadata?.termination_clause, true);
    assertEquals(payload.party_names?.length, 2);
  },
});

Deno.test({
  name: "buildLocalComplianceAnalysis returns top-level compliance results",
  fn: () => {
    const result = buildLocalComplianceAnalysis({
      title: "Strategic Partnership MOU",
      description:
        "The parties shall comply with all applicable laws and provide quarterly reports.",
      governing_law: "Kenya",
      ip_terms: "",
      renewal_terms: "",
      termination_clause: "",
      binding_metadata: {
        description: true,
        governing_law: true,
        ip_terms: false,
        renewal_terms: false,
        termination_clause: false,
      },
    });

    assertEquals(Array.isArray(result.flaggedRisks), true);
    assertEquals(typeof result.riskScore, "number");
    assertEquals(typeof result.suggestions.description, "string");
  },
});

Deno.test({
  name:
    "extractTextWithParser returns text for lightweight parser-backed extraction",
  async fn() {
    const file = new File(
      ["Memorandum of Understanding between the parties"],
      "sample.txt",
      {
        type: "text/plain",
      },
    );

    const text = await extractTextWithParser(file);

    assertEquals(typeof text, "string");
    assert(text.includes("Memorandum") || text.includes("Understanding"));
  },
});
