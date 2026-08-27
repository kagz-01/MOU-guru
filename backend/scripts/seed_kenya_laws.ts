// backend/scripts/seed_kenya_laws.ts
// Seeds the legal_statutes table with the core governing Acts of Kenya.
// Run with: deno run -A backend/scripts/seed_kenya_laws.ts

import { execute } from "../../database/connection.ts";

type Statute = {
  jurisdiction: string;
  act_title: string;
  part_title?: string;
  section_title: string;
  section_number?: string;
  content: string;
  keywords: string[];
};

const KENYA_STATUTES: Statute[] = [
  // ─────────────────────────────────────────────
  // THE CONSTITUTION OF KENYA, 2010
  // ─────────────────────────────────────────────
  {
    jurisdiction: "Kenya",
    act_title: "Constitution of Kenya, 2010",
    part_title: "Chapter 4 — Bill of Rights",
    section_title: "Article 27 — Equality and Freedom from Discrimination",
    section_number: "Article 27",
    content:
      "Every person is equal before the law and has the right to equal protection and equal benefit of the law. Equality includes the full and equal enjoyment of all rights and fundamental freedoms. Women and men have the right to equal treatment, including the right to equal opportunities in political, economic, cultural and social spheres.",
    keywords: [
      "equality",
      "discrimination",
      "rights",
      "equal treatment",
      "gender",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Constitution of Kenya, 2010",
    part_title: "Chapter 4 — Bill of Rights",
    section_title: "Article 31 — Right to Privacy",
    section_number: "Article 31",
    content:
      "Every person has the right to privacy, which includes the right not to have their person, home or property searched; their possessions seized; information relating to their family or private affairs unnecessarily required or revealed; or the privacy of their communications infringed.",
    keywords: [
      "privacy",
      "data",
      "personal information",
      "confidentiality",
      "communications",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Constitution of Kenya, 2010",
    part_title: "Chapter 4 — Bill of Rights",
    section_title: "Article 35 — Access to Information",
    section_number: "Article 35",
    content:
      "Every citizen has the right of access to information held by the State; information held by another person and required for the exercise or protection of any right or fundamental freedom. The State must publish and publicise any important information affecting the nation.",
    keywords: ["information", "access", "disclosure", "transparency", "state"],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Constitution of Kenya, 2010",
    part_title: "Chapter 4 — Bill of Rights",
    section_title: "Article 40 — Protection of Right to Property",
    section_number: "Article 40",
    content:
      "Subject to Article 65, every person has the right, either individually or in association with others, to acquire and own property of any description and in any part of Kenya. Parliament shall not enact a law that permits the State or any person to arbitrarily deprive a person of property of any description or of any interest in, or right over, any property of any description.",
    keywords: [
      "property",
      "intellectual property",
      "ownership",
      "IP",
      "rights",
      "asset",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Constitution of Kenya, 2010",
    part_title: "Chapter 4 — Bill of Rights",
    section_title: "Article 41 — Labour Relations",
    section_number: "Article 41",
    content:
      "Every person has the right to fair labour practices. Every worker has the right to fair remuneration; reasonable working conditions; to form, join or participate in the activities and programmes of a trade union; and to go on strike.",
    keywords: [
      "employment",
      "labour",
      "worker",
      "remuneration",
      "working conditions",
      "contract of service",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Constitution of Kenya, 2010",
    part_title: "Chapter 6 — Leadership and Integrity",
    section_title: "Article 73 — Responsibilities of Leadership",
    section_number: "Article 73",
    content:
      "Authority assigned to a State officer is a public trust to be exercised in a manner that brings honour to the nation and dignity to the office. The guiding principles of leadership and integrity shall include selection on the basis of personal integrity, competence and suitability; objectivity and impartiality in decision making; dedication to serving the people rather than personal gain.",
    keywords: [
      "integrity",
      "public trust",
      "leadership",
      "state officer",
      "accountability",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Constitution of Kenya, 2010",
    part_title: "Chapter 6 — Leadership and Integrity",
    section_title: "Article 75 — Conduct of State Officers",
    section_number: "Article 75",
    content:
      "A State officer shall behave, whether or not in the performance of official duties, in a way that avoids demeaning the office the officer holds. A State officer shall not use the office to improperly enrich themselves or alienate the property of the State.",
    keywords: [
      "conduct",
      "state officer",
      "conflict of interest",
      "enrichment",
      "public resources",
    ],
  },

  // ─────────────────────────────────────────────
  // LAW OF CONTRACT ACT (Cap. 23)
  // ─────────────────────────────────────────────
  {
    jurisdiction: "Kenya",
    act_title: "Law of Contract Act (Cap. 23)",
    part_title: "Formation of Contracts",
    section_title: "Section 3 — Contracts Required to be Written",
    section_number: "Section 3",
    content:
      "No suit shall be brought upon a contract for the disposition of an interest in land unless the contract upon which the suit is founded is in writing, signed by all the parties thereto, and the signature of each party signing has been attested by a witness. An agreement to refer a matter to arbitration shall be in writing.",
    keywords: [
      "contract",
      "written",
      "signature",
      "land",
      "witness",
      "formation",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Law of Contract Act (Cap. 23)",
    part_title: "Void Contracts",
    section_title: "Section 10 — Agreements Void for Uncertainty",
    section_number: "Section 10",
    content:
      "Agreements, the meaning of which is not certain, or capable of being made certain, are void. An agreement to make an agreement at some future date is not a binding contract if it is intended that the parties should negotiate and agree on material terms later.",
    keywords: [
      "void",
      "uncertainty",
      "vague",
      "agreement",
      "future",
      "certainty",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Law of Contract Act (Cap. 23)",
    part_title: "Performance and Breach",
    section_title: "Section 23 — Compensation for Breach",
    section_number: "Section 23",
    content:
      "When a contract has been broken, the party who suffers by the breach is entitled to receive from the party who has broken it, compensation for any loss or damage caused to him thereby, which naturally arose in the usual course of things from the breach, or which the parties knew, when they made the contract, to be likely to result from the breach of it.",
    keywords: [
      "breach",
      "compensation",
      "damages",
      "loss",
      "penalty",
      "performance",
      "remedy",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Law of Contract Act (Cap. 23)",
    part_title: "Performance and Breach",
    section_title: "Section 24 — Compensation for Consequential Loss",
    section_number: "Section 24",
    content:
      "If a party to a contract has, by his own act or omission, made it impossible or materially more difficult for the other party to perform it, that other party is excused from performing to the extent that performance has been rendered impossible or more difficult. The party in breach cannot claim damages for non-performance.",
    keywords: [
      "consequential loss",
      "impossible",
      "performance",
      "excuse",
      "breach",
      "omission",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Law of Contract Act (Cap. 23)",
    part_title: "Indemnity and Guarantee",
    section_title: "Section 26 — Contract of Indemnity",
    section_number: "Section 26",
    content:
      "A contract by which one party promises to save the other from loss caused to him by the conduct of the promisor himself, or by the conduct of any other person, is called a contract of indemnity. The promisee in a contract of indemnity, acting within the scope of his authority, is entitled to recover all damages which he may be compelled to pay in any suit.",
    keywords: [
      "indemnity",
      "loss",
      "indemnify",
      "liability",
      "hold harmless",
      "save harmless",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Law of Contract Act (Cap. 23)",
    part_title: "Quasi-Contracts",
    section_title: "Section 40 — Unjust Enrichment",
    section_number: "Section 40",
    content:
      "A person to whom money has been paid, or anything delivered, by mistake or under coercion, must repay or return it. A person who receives benefits under a contract that is later found to be void must restore those benefits to avoid unjust enrichment.",
    keywords: [
      "unjust enrichment",
      "restitution",
      "mistake",
      "void",
      "money paid",
      "coercion",
    ],
  },

  // ─────────────────────────────────────────────
  // DATA PROTECTION ACT, 2019
  // ─────────────────────────────────────────────
  {
    jurisdiction: "Kenya",
    act_title: "Data Protection Act, 2019",
    part_title: "Part III — Data Protection Principles",
    section_title: "Section 25 — Principles of Data Protection",
    section_number: "Section 25",
    content:
      "A data controller or data processor shall ensure that personal data is: processed in accordance with the right to privacy; processed lawfully, fairly and in a transparent manner in relation to any data subject; collected for explicit, specified and legitimate purposes and not further processed in a manner incompatible with those purposes; adequate, relevant and limited to what is necessary for the purpose; accurate and, where necessary, kept up to date; kept in a form which permits identification of data subjects for no longer than is necessary; and processed in a manner that ensures appropriate security using technical and organisational measures.",
    keywords: [
      "data protection",
      "personal data",
      "processing",
      "privacy",
      "purpose limitation",
      "data minimisation",
      "GDPR",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Data Protection Act, 2019",
    part_title: "Part III — Data Protection Principles",
    section_title: "Section 30 — Consent of Data Subject",
    section_number: "Section 30",
    content:
      "Unless processing is required by law, the processing of sensitive personal data is prohibited unless the data subject has given explicit consent to the processing for one or more specified purposes. Consent must be freely given, specific, informed and unambiguous.",
    keywords: [
      "consent",
      "data subject",
      "sensitive data",
      "explicit consent",
      "processing",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Data Protection Act, 2019",
    part_title: "Part V — Obligations of Data Controllers and Processors",
    section_title: "Section 41 — Security of Data",
    section_number: "Section 41",
    content:
      "A data controller or data processor shall implement appropriate technical and organisational measures to implement the data protection principles effectively and safeguard the rights of data subjects. They shall also implement measures to ensure that, by default, only personal data which are necessary for each specific purpose are processed. Such measures shall ensure appropriate security against unauthorised or unlawful processing and against accidental loss, destruction or damage.",
    keywords: [
      "data security",
      "technical measures",
      "organisational measures",
      "encryption",
      "breach",
      "security",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Data Protection Act, 2019",
    part_title: "Part VI — Rights of Data Subjects",
    section_title: "Section 46 — Right to Erasure",
    section_number: "Section 46",
    content:
      "A data subject has a right to have personal data erased without undue delay where the personal data is no longer necessary in relation to the purpose for which it was collected; where the data subject withdraws consent and there is no other legal ground for processing; or where the personal data has been unlawfully processed.",
    keywords: [
      "right to erasure",
      "delete",
      "data subject",
      "withdrawal of consent",
      "right to be forgotten",
    ],
  },

  // ─────────────────────────────────────────────
  // EMPLOYMENT ACT, 2007 (Cap. 226)
  // ─────────────────────────────────────────────
  {
    jurisdiction: "Kenya",
    act_title: "Employment Act, 2007 (Cap. 226)",
    part_title: "Part III — Contract of Service",
    section_title: "Section 9 — Written Contract of Service",
    section_number: "Section 9",
    content:
      "An employer shall, not later than two months after the commencement of employment, provide an employee with a written contract of service. The contract shall include the name and address of the employer; the name of the employee; the date of commencement of employment; the form and duration of the contract; the remuneration and the method of calculating that remuneration; the termination notice required by either party to terminate the contract.",
    keywords: [
      "employment",
      "contract of service",
      "written contract",
      "remuneration",
      "termination",
      "notice",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Employment Act, 2007 (Cap. 226)",
    part_title: "Part V — Termination of Contract of Service",
    section_title: "Section 35 — Minimum Notice",
    section_number: "Section 35",
    content:
      "Either party to a contract of service may, at any time, give notice of his intention to terminate the contract. The notice to be given shall not be less than twenty-eight days' written notice for an employee on a monthly pay period; not less than seven days' notice for a fortnight or weekly employee; and for a casual employee, the contract terminates at the end of the agreed period.",
    keywords: [
      "termination",
      "notice",
      "dismissal",
      "employment contract",
      "resignation",
      "redundancy",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Employment Act, 2007 (Cap. 226)",
    part_title: "Part V — Termination of Contract of Service",
    section_title: "Section 41 — Notification and Hearing",
    section_number: "Section 41",
    content:
      "Subject to Section 42(1), an employer shall, before terminating the employment of an employee, on the grounds of misconduct, poor performance or physical incapacity, hear and consider any representations made by the employee or a fellow employee acting as a representative. The employer must explain the nature of the allegation and give the employee an opportunity to respond.",
    keywords: [
      "fair hearing",
      "misconduct",
      "termination",
      "due process",
      "poor performance",
      "representation",
    ],
  },

  // ─────────────────────────────────────────────
  // INTELLECTUAL PROPERTY
  // ─────────────────────────────────────────────
  {
    jurisdiction: "Kenya",
    act_title: "Copyright Act (Cap. 130)",
    part_title: "Part II — Copyright",
    section_title: "Section 22 — Ownership of Copyright",
    section_number: "Section 22",
    content:
      "Subject to the provisions of this section, the author of a work shall be the first owner of the copyright in that work. Where a work is made by an author in the course of employment under a contract of service or apprenticeship, the employer shall, in the absence of any agreement to the contrary, be the first owner of copyright in the work.",
    keywords: [
      "copyright",
      "intellectual property",
      "IP",
      "ownership",
      "author",
      "employment",
      "work made for hire",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Industrial Property Act, 2001",
    part_title: "Part III — Patents",
    section_title: "Section 26 — Ownership of a Patent",
    section_number: "Section 26",
    content:
      "The right to a patent shall belong to the inventor. If two or more persons have jointly made an invention, the right to the patent shall belong to them jointly. The right may be assigned by contract, and the assignee shall become the patent holder. Where an invention is made in execution of a contract of employment, the employer is entitled to the patent unless the contract provides otherwise.",
    keywords: [
      "patent",
      "invention",
      "IP",
      "assignment",
      "intellectual property",
      "ownership",
      "employer",
    ],
  },

  // ─────────────────────────────────────────────
  // PUBLIC PROCUREMENT AND ASSET DISPOSAL ACT, 2015
  // ─────────────────────────────────────────────
  {
    jurisdiction: "Kenya",
    act_title: "Public Procurement and Asset Disposal Act, 2015",
    part_title: "Part IV — Tendering",
    section_title: "Section 66 — Open Tendering",
    section_number: "Section 66",
    content:
      "Subject to the provisions of this Act, a procuring entity shall use open tendering as the default procurement method. Open tendering requires public advertisement, equal access to tender documents, objective evaluation criteria, and award to the lowest responsive and responsible bidder or the most advantageous offer.",
    keywords: [
      "procurement",
      "tender",
      "government",
      "public institution",
      "competitive bidding",
      "MOU with government",
    ],
  },
  {
    jurisdiction: "Kenya",
    act_title: "Public Procurement and Asset Disposal Act, 2015",
    part_title: "Part VI — Contract Management",
    section_title: "Section 135 — Procurement Contracts",
    section_number: "Section 135",
    content:
      "A procurement contract shall be in writing and signed by both parties. All terms, including scope, price, delivery, performance standards and dispute resolution mechanism shall be stated clearly. Any variation or modification to the contract shall be in writing and agreed upon by both parties before implementation.",
    keywords: [
      "government contract",
      "procurement",
      "public sector MOU",
      "written contract",
      "variation",
      "modification",
    ],
  },

  // ─────────────────────────────────────────────
  // GENERAL / INTERNATIONAL COMMERCIAL LAW
  // ─────────────────────────────────────────────
  {
    jurisdiction: "General",
    act_title: "UNIDROIT Principles of International Commercial Contracts",
    section_title: "Article 1.7 — Good Faith and Fair Dealing",
    section_number: "Article 1.7",
    content:
      "Each party must act in accordance with good faith and fair dealing in international trade. The parties may not exclude or limit this duty. Good faith requires honesty, transparency and fair conduct throughout the life of the contract.",
    keywords: [
      "good faith",
      "fair dealing",
      "international",
      "honesty",
      "transparency",
      "commercial",
    ],
  },
  {
    jurisdiction: "General",
    act_title: "UNIDROIT Principles of International Commercial Contracts",
    section_title: "Article 7.4.1 — Right to Damages for Breach",
    section_number: "Article 7.4.1",
    content:
      "Any non-performance gives the aggrieved party a right to damages either exclusively or in conjunction with any other remedies except where the non-performance is excused under these Principles. Damages are to be paid for harm sustained as a result of the non-performance and must be foreseeable at the time of conclusion of the contract.",
    keywords: [
      "breach",
      "damages",
      "non-performance",
      "remedy",
      "international",
      "harm",
      "loss",
    ],
  },
];

export async function seedKenyaLaws() {
  console.log("⚖️  [Legal Seeder] Starting Kenyan & General law seed...");
  let inserted = 0;
  let skipped = 0;

  for (const statute of KENYA_STATUTES) {
    try {
      await execute(
        `
        INSERT INTO legal_statutes (jurisdiction, act_title, part_title, section_title, section_number, content, keywords)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
        ON CONFLICT DO NOTHING
        `,
        [
          statute.jurisdiction,
          statute.act_title,
          statute.part_title || null,
          statute.section_title,
          statute.section_number || null,
          statute.content,
          statute.keywords,
        ],
      );
      console.log(`  ✅ Seeded: ${statute.section_title}`);
      inserted++;
    } catch (err) {
      console.warn(
        `  ⚠️  Skipped (already exists or error): ${statute.section_title} — ${err}`,
      );
      skipped++;
    }
  }

  console.log(
    `\n⚖️  [Legal Seeder] Done. Inserted: ${inserted}, Skipped: ${skipped}`,
  );
}

if (import.meta.main) {
  seedKenyaLaws()
    .then(() => Deno.exit(0))
    .catch((e) => {
      console.error(e);
      Deno.exit(1);
    });
}
