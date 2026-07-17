// backend/engine/tools/legal_context.ts

export interface LegalFramework {
  jurisdiction: string;
  statutes: {
    title: string;
    description: string;
    relevant_excerpts: string[];
  }[];
}

const KENYA_LEGAL_FRAMEWORK: LegalFramework = {
  jurisdiction: "Kenya",
  statutes: [
    {
      title: "Constitution of Kenya, 2010",
      description: "The supreme law of the Republic of Kenya.",
      relevant_excerpts: [
        "Article 31: Privacy. Every person has the right to privacy, which includes the right not to have their person, home or property searched, their possessions seized, information relating to their family or private affairs unnecessarily required or revealed, or the privacy of their communications infringed.",
        "Article 40: Protection of Right to Property. Every person has the right, either individually or in association with others, to acquire and own property of any description and in any part of Kenya. Intellectual property is protected.",
      ],
    },
    {
      title: "The Law of Contract Act (Cap. 23)",
      description:
        "Governs the formation and enforceability of contracts in Kenya.",
      relevant_excerpts: [
        "Section 3(3): No suit shall be brought upon a contract for the disposition of an interest in land unless the contract upon which the suit is founded is in writing, signed by all the parties thereto, and the signature of each party signing has been attested by a witness.",
        "Common Law Application: The common law of England relating to contract, as modified by doctrines of equity, applies in Kenya subject to the Act.",
      ],
    },
    {
      title: "Data Protection Act, 2019",
      description:
        "Regulates the processing of personal data, the provision of rights of data subjects, and creation of the Office of the Data Protection Commissioner.",
      relevant_excerpts: [
        "Section 25: Principles of data protection. Data must be processed in accordance with the right to privacy, lawfully, fairly and in a transparent manner. Data must be collected for explicit, specified and legitimate purposes.",
        "Section 41: Security of Data. A data controller or data processor shall implement appropriate technical and organisational measures to implement the data protection principles effectively and safeguard data.",
      ],
    },
  ],
};

const DEFAULT_LEGAL_FRAMEWORK: LegalFramework = {
  jurisdiction: "General / International Commercial Law",
  statutes: [
    {
      title: "General Principles of Commercial Contracts",
      description:
        "Standard internationally recognized principles of B2B contracting.",
      relevant_excerpts: [
        "Good Faith and Fair Dealing: Parties must act in accordance with good faith and fair dealing in international trade.",
        "Pacta Sunt Servanda: A contract validly entered into is binding upon the parties. It can only be modified or terminated in accordance with its terms or by agreement.",
      ],
    },
  ],
};

/**
 * Returns the legal context string injected into the LLM prompts.
 * If the jurisdiction is not found, returns a generic international law context.
 */
export function getLegalContextForJurisdiction(
  jurisdiction: string | undefined,
): string {
  if (!jurisdiction) {
    return formatFramework(DEFAULT_LEGAL_FRAMEWORK);
  }

  const normalized = jurisdiction.toLowerCase().trim();
  if (normalized.includes("kenya")) {
    return formatFramework(KENYA_LEGAL_FRAMEWORK);
  }

  // Fallback if we don't have that specific jurisdiction modeled yet
  return formatFramework(DEFAULT_LEGAL_FRAMEWORK);
}

function formatFramework(framework: LegalFramework): string {
  let output = `[JURISDICTION: ${framework.jurisdiction}]\n\n`;
  for (const statute of framework.statutes) {
    output += `--- ${statute.title} ---\n`;
    output += `Description: ${statute.description}\n`;
    output += `Excerpts:\n`;
    for (const excerpt of statute.relevant_excerpts) {
      output += `- ${excerpt}\n`;
    }
    output += `\n`;
  }
  return output.trim();
}
