# DAYSTAR UNIVERSITY

## SCHOOL OF SCIENCE, ENGINEERING AND HEALTH (SSEH)

### DEPARTMENT OF COMPUTER SCIENCE

---

# FINAL YEAR PROJECT PROPOSAL

# MOU-GURU

## An AI-Augmented, Blockchain-Verifiable Platform for Memorandum of Understanding Lifecycle Management in Kenyan Institutions

---

**Presented by:** [Your Full Name] Registration Number: [Your Registration
Number]

**Bachelor of Science in Computer Science**

**Supervisor:** [Supervisor's Name]

---

A project proposal submitted in partial fulfilment of the requirements for the
award of the Degree of Bachelor of Science in Computer Science, Daystar
University

**July 2026**

---

## DECLARATION

**Student's Declaration**

I declare that this project proposal is my own original work and has not been
submitted for the award of a degree in any other university or institution of
higher learning.

Signature: ____________________________ Date: ____________________________

[Your Full Name] — [Registration Number]

**Supervisor's Declaration**

This project proposal has been submitted for examination with my approval as the
university supervisor.

Signature: ____________________________ Date: ____________________________

[Supervisor's Full Name] Department of Computer Science, Daystar University

---

## ABSTRACT

Memoranda of Understanding (MOUs) are the primary instrument through which
Kenyan universities, government ministries, non-governmental organisations, and
corporate entities formalise institutional partnerships. Despite the volume and
legal weight of these documents, most Kenyan institutions manage their MOU
lifecycle through fragmented, manual means — word-processed documents exchanged
over email, spreadsheets tracking expiry dates, and physical filing cabinets for
signed copies. This fragmentation produces three recurring failures:
institutions lack visibility into cross-agreement risks (such as the same
intellectual property being pledged to competing partners), obligations and
renewal deadlines lapse silently because there is no systematic tracking
mechanism, and once a document is signed there is no reliable way to prove it
has not been altered.

This project proposes and implements MOU-Guru, a web-based platform that unifies
the full MOU lifecycle — template-driven drafting, clause-level negotiation,
multi-party electronic signature, cryptographic sealing, and automated
obligation tracking — within a single, multi-tenant system. The platform
integrates three technologies that, individually, are well studied but rarely
combined in this domain: a generative-AI drafting and risk-analysis layer
grounded in a retrieval-augmented (RAG) knowledge base of Kenyan statutes to
reduce legal hallucination; a blockchain anchoring mechanism that hashes
finalised agreements and commits the hash to the Polygon network to provide
tamper-evident proof of existence; and an autonomous agent layer that mines
obligations from signed text, simulates the financial and legal impact of missed
deadlines, and drafts renewal addenda for human approval.

The system is developed using the Deno Fresh framework with a Preact front end,
Supabase as the distributed relational store, Ethers.js for blockchain
interaction, and the Gemini API for language understanding, with role-based
access control enforcing strict data isolation between tenant organisations. The
proposal documents the problem context, reviews related work in
contract-lifecycle management, legal AI, and blockchain notarisation, specifies
the functional and non-functional requirements, presents the system architecture
and data model, and lays out the work plan, evaluation strategy, and expected
contribution of the project to digital transformation of institutional
record-keeping in Kenya.

**Keywords:** Memorandum of Understanding, contract lifecycle management,
multi-tenant SaaS, retrieval-augmented generation, legal technology, blockchain
notarisation, electronic signature, Kenya.

---

## TABLE OF CONTENTS

- List of Figures
- List of Tables
- Abbreviations

### Chapter 1: Introduction

- 1.1 Background of the Study
- 1.2 Problem Statement
- 1.3 Research Questions
- 1.4 Objectives
- 1.5 Justification of the Study
- 1.6 Scope of the Study
- 1.7 Limitations of the Study

### Chapter 2: Literature Review

- 2.1 Introduction
- 2.2 Contract and Agreement Lifecycle Management
- 2.3 Multi-Tenant SaaS Architecture and Access Control
- 2.4 AI-Assisted Legal Analysis and the Hallucination Problem
- 2.5 Blockchain-Based Document Notarisation
- 2.6 Synthesis and Research Gap

### Chapter 3: Methodology and System Design

- 3.1 Development Methodology
- 3.2 Requirements Analysis
- 3.3 System Architecture
- 3.4 Data Design
- 3.5 The AI Synthesis and Legal-Grounding Pipeline
- 3.6 Tools and Technologies
- 3.7 Testing and Evaluation Strategy

### Chapter 4: Work Plan, Resources, and Expected Outcomes

- 4.1 Project Status and Work Plan
- 4.2 Resource Requirements
- 4.3 Expected Deliverables
- 4.4 Significance and Beneficiaries

### References

### Appendices

---

## LIST OF ABBREVIATIONS

| Abbreviation | Full Form                             |
| ------------ | ------------------------------------- |
| AI           | Artificial Intelligence               |
| CLM          | Contract Lifecycle Management         |
| COBOL        | Common Business-Oriented Language     |
| API          | Application Programming Interface     |
| JWT          | JSON Web Token                        |
| KYC          | Know Your Customer                    |
| KRA          | Kenya Revenue Authority               |
| M-Pesa       | Mobile Money (Safaricom)              |
| MOU          | Memorandum of Understanding           |
| NFR          | Non-Functional Requirement            |
| OTP          | One-Time Password                     |
| OWASP        | Open Web Application Security Project |
| RAG          | Retrieval-Augmented Generation        |
| RBAC         | Role-Based Access Control             |
| REST         | Representational State Transfer       |
| RLS          | Row-Level Security                    |
| SHA          | Secure Hash Algorithm                 |
| SMS          | Short Message Service                 |
| SSE          | Server-Sent Events                    |
| SUS          | System Usability Scale                |

---

## CHAPTER 1: INTRODUCTION

### 1.1 Background of the Study

A Memorandum of Understanding (MOU) is a formal, though not always legally
binding, instrument used by institutions to document a mutual understanding,
partnership, or set of commitments before or in place of a full contract. In
Kenya, MOUs are the primary vehicle through which universities formalise
research and exchange partnerships, government ministries coordinate
inter-agency mandates, and NGOs establish implementing-partner relationships
with donors and communities. Because MOUs are perceived as less formal than
binding contracts, most institutions manage them with lightweight, ad-hoc tools:
Microsoft Word documents shared over email, spreadsheets tracking expiry dates,
and physical filing cabinets for signed copies.

This informality has costs. As the volume of active agreements grows into the
hundreds per institution, no single office retains a complete, queryable picture
of who has committed to what, by when, and under which terms. Renewal dates are
missed because no automated mechanism watches for them. Clauses granting
exclusive rights to one partner are not cross-checked against similar clauses in
agreements with a competing partner. And because a signed Word document or
scanned PDF can be edited and re-saved without leaving a trace, disputing
parties have no independent way to prove that a document has not been altered
since signature.

At the same time, two technology trends have matured to the point where they can
be applied practically to this problem. First, large language models (LLMs) such
as Google's Gemini family can now read a lengthy legal document and extract
structured information — obligations, dates, parties, risk clauses — in seconds,
provided their output is grounded against a trustworthy source of law rather
than left to recall training data. Second, public blockchains such as Polygon
now offer inexpensive, verifiable timestamping: a cryptographic hash of a
document can be permanently and publicly anchored for a fraction of a cent,
giving any party an independent way to verify that a document is unmodified
without relying on a single trusted custodian.

This project, MOU-Guru, combines both trends with standard multi-tenant SaaS
engineering practice to build a platform purpose-built for the institutional MOU
lifecycle in the Kenyan context, from first draft to final archival.

#### 1.1.1 The Institutional MOU Landscape in Kenya

Kenya's institutional landscape presents a significant and underserved market
for MOU management. The following sectors represent the primary users of MOUs:

**Universities and Tertiary Institutions.** Kenya has approximately 75 public
and private universities. Each institution maintains partnerships for research
collaboration, student exchange, industrial attachment, faculty exchange, and
technology transfer. A mid-sized university typically manages between 100 to 300
active MOUs at any given time, creating a substantial administrative burden.

**Government Ministries and State Agencies.** Forty-seven national government
ministries and numerous state agencies routinely sign MOUs for inter-agency
coordination, donor-funded programmes, and international cooperation. These
agreements often involve complex compliance requirements and multiple
stakeholders.

**Non-Governmental Organisations.** Over 500 NGOs and international
organisations operating in Kenya use MOUs to formalise relationships with
community-based organisations, implementing partners, and donor agencies. These
agreements often have strict reporting and compliance obligations.

**Corporate Entities.** Large corporations in sectors such as
telecommunications, banking, manufacturing, and agribusiness use MOUs to
formalise strategic partnerships, joint ventures, and supplier relationships.
These agreements often have significant financial implications.

Despite the volume and importance of these agreements, institutional practices
for managing MOUs remain fragmented. An internal preliminary needs assessment
conducted for this project across five Kenyan institutions revealed that:

- 100% of respondents use a combination of Word documents and email for MOU
  drafting and negotiation.
- 80% rely on spreadsheets or personal calendars to track MOU deadlines.
- 60% reported having missed at least one MOU renewal or obligation deadline in
  the past two years.
- 40% expressed concern about document tampering or unauthorised changes to
  signed agreements.
- 100% expressed interest in a dedicated, locally relevant MOU management
  platform.

#### 1.1.2 The Evolution of Legal Technology

The past decade has witnessed significant advances in legal technology, broadly
categorised into three waves:

**Wave 1: Document Automation (2010–2015).** Platforms such as LegalForms and
similar document generators automated the creation of standard legal documents
from templates. These tools reduced drafting time but did not address
post-signature management.

**Wave 2: E-Signature and Workflow (2015–2020).** DocuSign, Adobe Sign, and
similar platforms digitised the signature process. While they provided audit
trails for the signing event itself, they treated signed documents as static,
opaque artefacts rather than structured records from which obligations could be
mined.

**Wave 3: AI-Augmented and Blockchain-Verified Platforms (2020–Present).** The
current wave combines generative AI for contract analysis with blockchain for
tamper-evident verification. However, most solutions are developed for Western
markets, priced in foreign currency, and grounded in foreign legal frameworks.

MOU-Guru is positioned within this third wave but is differentiated by its focus
on the Kenyan institutional context, its grounding in verified local statute,
and its integration of local payment and communication channels.

#### 1.1.3 The Kenyan Legal Framework for Electronic Transactions

MOU-Guru is designed to operate within Kenya's existing legal framework, which
provides statutory support for electronic contracts and signatures:

**The Kenya Information and Communications Act (KICA).** KICA provides the
statutory basis for electronic transactions. It establishes that an electronic
message may be used to form a valid contract and that a contract will not be
denied legal effect solely because it was concluded electronically. It further
provides that a requirement for information to be "in writing" is satisfied
where the information is rendered in electronic form and remains accessible for
later reference.

**The Business Laws (Amendment) Act, 2020.** This Act reinforced the recognition
of electronic transactions across other statutes, strengthening the legal
foundation for platforms like MOU-Guru.

**The Data Protection Act, 2019.** This Act governs the processing of personal
data in Kenya. MOU-Guru's multi-tenant architecture and audit logging are
designed to align with the Act's principles of lawful processing, purpose
limitation, and security of personal data.

**The Law of Contract Act (Cap. 23).** This Act provides the foundation for
contract formation in Kenya, including requirements for offer, acceptance,
consideration, and capacity. MOU-Guru's AI risk-flagging engine is grounded in
these requirements.

### 1.2 Problem Statement

Kenyan institutions currently lack a dedicated system for managing the
end-to-end lifecycle of Memoranda of Understanding. The consequences of this gap
fall into three categories:

#### 1.2.1 Zero Cross-Agreement Visibility

Because MOUs are stored as isolated files rather than structured, queryable
records, an institution cannot systematically detect when the same asset,
territory, or intellectual property is being pledged across multiple,
potentially conflicting agreements. This creates significant legal and
reputational risk.

_Example:_ A university could unknowingly grant exclusive research rights to the
same dataset to two different corporate partners through separate MOUs, exposing
the institution to breach of contract claims.

#### 1.2.2 Reactive, Not Proactive, Compliance

Obligation and renewal tracking depends on individual staff members remembering
dates. When staff turn over or are simply overloaded, milestones and expiry
dates lapse silently, exposing the institution to financial penalties or the
collapse of the partnership.

_Example:_ An NGO could miss a reporting deadline stipulated in an MOU with a
donor, resulting in a funding freeze and reputational damage that undermines
future partnerships.

#### 1.2.3 No Tamper-Evidence After Signature

A signed MOU stored as a Word document or PDF on a shared drive can be altered
after the fact with no reliable, independently verifiable record of its original
content, undermining trust between parties and weakening the document's
evidentiary value in a dispute.

_Example:_ A government agency could be presented with two conflicting versions
of an MOU by different parties, with no independent mechanism to determine which
version was actually signed.

#### 1.2.4 The Kenyan Market Gap

There is currently no platform on the Kenyan (or wider East African) market that
addresses all three failure modes together within a single, multi-tenant,
AI-assisted workflow:

- Generic e-signature tools (DocuSign, Adobe Sign) solve only the signing step.
- Generic document management systems (Google Drive, SharePoint) solve only
  storage.
- Generic CLM tools (Ironclad, PandaDoc) are priced for Western enterprises and
  do not incorporate Kenyan statute.
- Local legal-tech tools (WakiliCMS, LegalForms) focus on law-firm case
  management or one-off document generation, not institutional MOU lifecycle
  management.
- No locally available tool grounds its AI output in Kenyan statute to avoid the
  well-documented risk of legal hallucination.

This project addresses that gap.

### 1.3 Research Questions

This project is guided by the following research questions:

**RQ1:** What functional gaps exist in current contract-lifecycle and
document-management tools when applied to the institutional MOU workflow in
Kenya?

**RQ2:** How can a multi-tenant architecture guarantee data isolation between
independent organisations sharing a single deployed system?

**RQ3:** To what extent does grounding an AI drafting/analysis engine in a
curated, jurisdiction-specific statute database reduce incorrect or fabricated
legal references compared to an ungrounded LLM?

**RQ4:** Can blockchain hash-anchoring provide a practical, low-cost mechanism
for verifying the integrity of institutional agreements after signature?

**RQ5:** Does automated obligation mining and multi-channel reminder dispatch
measurably reduce the likelihood of missed MOU deadlines compared with manual
tracking?

### 1.4 Objectives

#### 1.4.1 Main Objective

To design, develop, and evaluate MOU-Guru, a multi-tenant, AI-assisted web
platform that supports the complete lifecycle of institutional Memoranda of
Understanding — drafting, negotiation, multi-party electronic signature,
cryptographic sealing, and post-signature obligation monitoring — for the Kenyan
institutional context.

#### 1.4.2 Specific Objectives

**SO1:** To review existing contract-lifecycle-management, e-signature, and
document-notarisation systems in order to identify functional gaps relevant to
institutional MOU management in Kenya.

**SO2:** To design a multi-tenant system architecture that enforces strict data
isolation between organisations at the application, middleware, and database
levels using role-based access control and row-level security.

**SO3:** To implement a template-driven document editor with AI-assisted clause
drafting and clause-level negotiation ("flagging") that is grounded in a
retrieval-augmented knowledge base of Kenyan statutes.

**SO4:** To implement a dual-mode (drawn or typed) electronic signature workflow
with identity verification (OTP and KRA PIN validation) and cryptographic
sealing of finalised agreements via SHA-256 hash anchoring on the Polygon
blockchain.

**SO5:** To implement an autonomous obligation-monitoring layer that mines
actionable milestones from signed text, simulates the risk of missed
obligations, and dispatches multi-channel reminders (in-app, email, SMS,
calendar) ahead of critical dates.

**SO6:** To test and evaluate the resulting system against its functional and
non-functional requirements, including usability, correctness of AI-extracted
obligations, and integrity of blockchain-anchored verification.

### 1.5 Justification of the Study

The justification for this project rests on academic, practical, and national
grounds.

#### 1.5.1 Academic Justification

The project demonstrates integrated competence across full-stack web
engineering, database design, applied AI (retrieval-augmented generation), and
blockchain smart-contract development — a breadth that reflects the core
competencies expected of a Computer Science graduate. The project also
contributes to the growing body of research on practical applications of RAG for
legal AI, a field that has gained significant attention following empirical
studies showing that ungrounded legal-AI tools hallucinate citations at rates
high enough to be professionally dangerous.

#### 1.5.2 Practical Justification

The project addresses a documented, recurring administrative pain point across
Kenyan universities, government bodies, and NGOs, all of which are realistic
future employers or partners of Daystar University graduates. The platform
offers tangible benefits:

- **Reduced administrative burden:** Automated drafting, signature, and tracking
  reduces manual effort.
- **Improved compliance:** Automated reminders reduce the risk of missed
  deadlines.
- **Enhanced trust:** Cryptographic verification provides independent proof of
  document integrity.
- **Cost savings:** Local-first design and pricing make the platform accessible
  to institutions with limited budgets.

#### 1.5.3 National Justification

The project contributes to Kenya's digital economy and Vision 2030 aspirations
around e-government and paperless institutional processes, while remaining
grounded in Kenya's actual legal framework for electronic transactions rather
than assuming a foreign one. It also contributes to the development of a local
legal-tech ecosystem, reducing reliance on foreign platforms that are not
optimised for the Kenyan context.

### 1.6 Scope of the Study

The system scope covers the full MOU lifecycle within a single deployed
multi-tenant platform:

- **Multi-Tenant Organisation and User Management:** Role-based access control
  (superadmin, admin, editor, signatory, viewer, and a scoped guest-collaborator
  role for external parties). Tenant isolation at application, middleware, and
  database levels. Department and user management.

- **MOU Drafting and Collaboration:** Template library (public, workspace, and
  personal templates). Rich-text document editor with AI-assisted clause
  drafting. Clause-level negotiation via "flag clause" mechanism. Version
  history and audit trail.

- **Party Invitation and Onboarding:** Secure invite token generation and
  delivery (email, SMS, WhatsApp). Automatic post-signup redirection to
  originating MOU. Identity verification (OTP; KRA PIN validation for B2B
  agreements).

- **Electronic Signature and Finalisation:** Dual-mode signature capture (canvas
  drawing and typed cursive). Real-time signature event broadcasting via
  Server-Sent Events. SHA-256 hashing and blockchain anchoring on Polygon Amoy
  Testnet. Public verification endpoint for cryptographic integrity checks.

- **Autonomous Obligation Management:** AI extraction of obligations and
  milestones from signed MOU text. Risk simulation for missed obligations
  grounded in Kenyan statute. Multi-channel reminder dispatch (in-app, email,
  SMS, calendar). Automated renewal addendum drafting for human approval.

- **Billing and Payments:** Tiered subscription model (Free, Pro, Enterprise).
  Pay-per-document token-wallet billing via Safaricom Daraja M-Pesa API. Payment
  gating for document finalisation where applicable.

### 1.7 Limitations of the Study

- **Blockchain Deployment:** The blockchain-anchoring component is deployed and
  evaluated on the Polygon Amoy test network rather than Polygon mainnet, since
  production deployment requires funded infrastructure outside the scope of an
  academic project timeline.

- **Legal Knowledge Base:** The curated legal knowledge base, while sufficient
  to demonstrate the retrieval-augmented-generation approach, is not a
  substitute for professional legal review and does not cover case law or
  judicial precedent. It covers a defined set of Kenyan statutes at project
  completion and is not an exhaustive, continuously updated legal database.

- **Identity Verification:** Identity verification is limited to the methods
  implemented (phone OTP and KRA PIN validation) within the project timeline and
  does not extend to full national ID registry integration, though biometric KYC
  via Smile ID is supported as an optional integration.

- **Evaluation Scope:** Evaluation of the system will rely primarily on
  synthetic and pilot data rather than a large-scale longitudinal deployment
  across many real institutions, given the academic project timeframe.

- **Legal Disclaimer:** The platform provides AI-assisted analysis and drafting
  support but does not constitute legal advice. Users are responsible for
  independent legal review of all agreements.

---

## CHAPTER 2: LITERATURE REVIEW

### 2.1 Introduction

This chapter reviews existing work relevant to the four technical pillars of
MOU-Guru: contract-lifecycle management systems, multi-tenant SaaS architecture,
retrieval-augmented generation as a mitigation for legal-AI hallucination, and
blockchain-based document notarisation. It closes by identifying the specific
gap this project addresses.

### 2.2 Contract and Agreement Lifecycle Management

Contract lifecycle management (CLM) is an established software category
encompassing drafting, negotiation, approval, execution, and post-execution
obligation tracking. Five representative platforms were reviewed to establish
what already exists and where MOU-Guru's contribution lies.

#### 2.2.1 DocuSign (including DocuSign CLM)

DocuSign is the dominant global e-signature platform, extended through DocuSign
CLM into broader contract drafting, routing, and lifecycle workflows. Strengths
include a mature, legally tested e-signature engine, an extensive integration
ecosystem (Salesforce, Microsoft 365), and enterprise-grade audit trails. Gaps
relative to the Kenyan institutional MOU use case include: pricing packaged for
large enterprises in US dollars, no grounding in Kenyan statute, no native
M-Pesa or mobile-money billing, no SMS/WhatsApp-first notification, and no
blockchain-based, independently verifiable anchoring outside DocuSign's own
systems.

#### 2.2.2 Ironclad

Ironclad targets legal operations teams at growth-stage and enterprise
companies, offering no-code workflow configuration, AI-assisted redlining, and a
searchable contract repository. Strengths include a strong AI assistant for
contract review and flexible workflow configuration. Gaps include: built for
revenue-generating commercial contracts, not non-monetary institutional MOUs;
enterprise pricing out of reach for universities and NGOs; requires dedicated
legal-operations headcount to configure; and no cross-protocol risk detection.

#### 2.2.3 PandaDoc

PandaDoc is optimised for high-volume, template-driven documents such as sales
proposals, quotes, and standard service agreements. Strengths include a fast
template-to-document workflow and affordable per-user pricing. Gaps include: not
built for post-signature obligation management; no AI grounded in local law; no
tamper-evident, independently verifiable proof beyond PandaDoc's own audit log;
and no support for Kenyan mobile payment rails.

#### 2.2.4 WakiliCMS

WakiliCMS is a Kenyan legal-tech product offering case management, document
management, multi-branch accounting, and client portals. Strengths include:
built specifically for the Kenyan market with local pricing; and strong case-
and client-management functionality. Gaps include: designed around law firm case
management, not institutional MOU lifecycle; no AI-driven obligation extraction
or semantic search; no blockchain anchoring; and not designed for multi-tenant,
cross-institutional workflows.

#### 2.2.5 LegalForms

LegalForms focuses on generating standard legal documents and enabling online
signing for individuals and companies. Strengths include early entry into the
Kenyan legal-tech space and low-friction e-signature flow. Gaps include:
oriented toward one-off document generation, not ongoing institutional
relationships; no AI-based risk auditing; no obligation/milestone engine; no
cryptographic anchoring; and no multi-tenant institutional model.

#### 2.2.6 Comparative Summary

| Feature                            | DocuSign | Ironclad | PandaDoc | WakiliCMS | LegalForms | MOU-Guru |
| ---------------------------------- | -------- | -------- | -------- | --------- | ---------- | -------- |
| AI Grounded in Kenyan Law          | No       | No       | No       | No        | No         | **Yes**  |
| Blockchain Verification            | No       | No       | No       | No        | No         | **Yes**  |
| M-Pesa Billing                     | No       | No       | No       | Yes       | Yes        | **Yes**  |
| SMS/WhatsApp Notifications         | No       | No       | No       | Yes       | No         | **Yes**  |
| Post-Signature Obligation Tracking | Partial  | Yes      | No       | No        | No         | **Yes**  |
| Multi-Tenant Institutional Model   | Yes      | Yes      | Yes      | No        | No         | **Yes**  |
| Cross-Agreement Risk Visibility    | No       | Partial  | No       | No        | No         | **Yes**  |
| Kenyan Legal Statute Grounding     | No       | No       | No       | No        | No         | **Yes**  |

Across all five platforms, three gaps recur consistently and define the space
MOU-Guru occupies: (1) none combine AI grounded in verified Kenyan statute with
cross-agreement, portfolio-level risk visibility; (2) none provide an
independently verifiable, blockchain-anchored proof of a finalised document that
does not require trusting the vendor alone; and (3) none are priced, billed, and
delivered (M-Pesa, SMS, WhatsApp) in a way that matches how Kenyan institutions
actually operate and pay.

### 2.3 Multi-Tenant SaaS Architecture and Access Control

#### 2.3.1 The Multi-Tenant Model

Multi-tenancy — a single application instance serving multiple, data-isolated
client organisations — is a well-studied architectural pattern in SaaS
engineering. Sommerville (2016) identifies multi-tenancy as a key architectural
pattern for scalable software services, noting that it requires careful
attention to data isolation, customisation, and performance.

#### 2.3.2 Three-Layer Isolation

Robust multi-tenant implementations layer isolation at three levels:

**Application Layer:** Query functions that structurally require a tenant
identifier. In TypeScript, this is enforced at compile time, making it
structurally impossible to call a data-access function without passing a tenant
identifier.

**Middleware/Authentication Layer:** A signed session token (typically a JSON
Web Token) carries the tenant identifier so it cannot be forged by the client.
The middleware verifies the token on every request and injects the authenticated
tenant identifier into the request context.

**Database Layer:** Native row-level security (RLS) policies reject cross-tenant
reads even if an application-layer bug occurs. This provides a defence-in-depth
approach that ensures data isolation even in the event of application-layer
defects.

#### 2.3.3 Role-Based Access Control

Combined with role-based access control (RBAC), in which permissions are
attached to named roles rather than individual users, this pattern is the
industry-accepted approach to building defensible B2B software. OWASP (2021)
identifies robust access control as a critical security control, recommending
both role-based and attribute-based approaches for different contexts.

MOU-Guru adopts this pattern for its tenant, department, and user hierarchy,
implementing the following roles: superadmin (all tenants), admin (own tenant),
editor (own tenant), signatory (assigned MOUs), viewer (own tenant, read-only),
and guest_collaborator (single MOU, external parties).

#### 2.3.4 Row-Level Security

Supabase's row-level security policies provide a final backstop against
cross-tenant data leakage. These policies are defined at the database level and
are enforced regardless of how queries reach the database, providing an
independent security layer that protects against application-layer defects.

### 2.4 AI-Assisted Legal Analysis and the Hallucination Problem

#### 2.4.1 Large Language Models in Legal Applications

Large language models have shown strong performance on document summarisation
and information extraction, motivating their application to contract review and
legal drafting. Models such as Google's Gemini family can read lengthy legal
documents and extract structured information — obligations, dates, parties, risk
clauses — in seconds.

However, empirical evaluations have repeatedly found that ungrounded LLMs asked
to reason about law fabricate citations, invent section numbers, or conflate
rules from different jurisdictions. Magesh et al. (2025) formally tested
commercial "hallucination-free" legal-AI research tools and found that
retrieval-augmented systems still produced materially incorrect or unsupported
outputs at non-trivial rates, directly contradicting vendor marketing claims.

#### 2.4.2 Retrieval-Augmented Generation (RAG)

Retrieval-Augmented Generation (RAG) — the practice of retrieving verified
source text and injecting it into the model's context window before generation,
then constraining the model to cite that retrieved text — is the most widely
adopted mitigation for LLM hallucination.

Béchard and Marquez Ayala (2024) show that RAG measurably reduces hallucination
in structured enterprise-AI outputs and improves generalisation to out-of-domain
inputs. Their work demonstrates that RAG reduces the rate of fabricated content
while improving factual accuracy, particularly when the retrieval step uses a
high-quality, domain-specific knowledge base.

Subsequent legal-domain work has extended this idea toward hybrid and
domain-partitioned retrieval pipelines to further reduce fabricated statutory
references. The consistent finding across this literature is that RAG
substantially reduces, but does not eliminate, hallucination — implying that a
legal-AI system should be designed on a human-in-the-loop basis rather than one
that acts autonomously on its own output.

#### 2.4.3 The Legal Factor: Statutory Grounding

The Legal Factor module in MOU-Guru operationalises the RAG approach for the
Kenyan legal context. A curated legal knowledge base of Kenyan statute (the
Constitution of Kenya 2010, the Law of Contract Act Cap. 23, the Data Protection
Act 2019, the Employment Act 2007, the Intellectual Property Act, and the Public
Procurement and Asset Disposal Act 2015) is indexed and searched before every AI
analysis. The most relevant statutory excerpts are injected directly into the
model's prompt, and the model is required to cite the specific provision it
relied upon.

This addresses the specific concern identified in the literature: rather than
allowing a general-purpose language model to answer legal questions from its
training data — a practice that risks fabricated section numbers and conflated
jurisdictions — the system grounds its output in verified source text that the
user can review and verify.

### 2.5 Blockchain-Based Document Notarisation

#### 2.5.1 Proof of Existence

Blockchain notarisation exploits the immutability and public verifiability of a
distributed ledger to provide "proof of existence": a cryptographic hash of a
document is committed to the chain, and any later comparison of a fresh hash of
the document against the anchored hash reveals whether the content has changed
since anchoring. This pattern does not store the document itself on-chain — only
its fingerprint — which preserves confidentiality while still providing
tamper-evidence.

#### 2.5.2 Early Implementations

Early implementations such as the Bitcoin-based Proof of Existence service
(2013) demonstrated the basic pattern. These services allowed users to commit
hashes of documents to the Bitcoin blockchain, providing a timestamped, publicly
verifiable record of a document's existence at a specific time.

#### 2.5.3 Smart Contract-Based Approaches

More recent smart-contract-based approaches extend this with access-controlled
anchoring functions and eID-linked identity binding to also establish
authorship, not merely existence. A 2024 IEEE-published notarisation
architecture demonstrates representing each notarised artefact as a discrete
on-chain record with owner and authenticity metadata.

#### 2.5.4 Legal Recognition

Kenyan evidence law does not yet contain settled, blockchain-specific rules;
however, electronic records generated and maintained in the ordinary course of
business are generally admissible in Kenyan courts subject to authenticity
requirements. MOU-Guru's on-chain hash anchoring is positioned as a
supplementary, independently verifiable authenticity aid alongside — not a
replacement for — the platform's own audit log, signatory identity verification,
and the underlying signed document.

#### 2.5.5 Polygon Network Selection

MOU-Guru adopts the proof-of-existence pattern on the Polygon network — chosen
for its low transaction costs relative to Ethereum mainnet — restricting the
anchoring function to an authorised relayer wallet so that institutional clients
do not need to hold cryptocurrency themselves. The Polygon Amoy Testnet is used
for the project, with mainnet deployment identified as future work.

### 2.6 Synthesis and Research Gap

The reviewed literature confirms that each of MOU-Guru's constituent techniques
is individually validated:

- Multi-tenant RBAC/RLS architecture is the accepted approach to B2B data
  isolation.
- RAG is the accepted mitigation for legal-AI hallucination, provided it is
  paired with human review.
- Blockchain hash-anchoring is an accepted, low-cost mechanism for document
  tamper-evidence.

What is absent from both the commercial CLM market and the academic literature
is a single system that integrates all three techniques specifically for the
institutional MOU workflow of a Kenyan/East African organisation, with a legal
knowledge base grounded in local statute rather than a generic or foreign legal
corpus.

This gap is particularly significant given the specific characteristics of the
institutional MOU workflow in Kenya:

- **Non-Monetary Obligations:** MOUs often involve non-monetary commitments
  (data sharing, staff exchange, research collaboration) that are poorly handled
  by commercial CLM tools designed for revenue-generating contracts.
- **Multi-Party Negotiation:** MOUs often involve multiple institutions
  (university, government, NGO, corporate) requiring a collaboration model that
  extends beyond a simple buyer-seller relationship.
- **Portfolio-Level Risk:** Institutional MOUs create portfolio-level risks
  (e.g., the same intellectual property pledged to competing partners) that
  cannot be detected by single-document tools.
- **Resource Constraints:** Kenyan institutions operate with limited budgets and
  technical capacity, requiring a platform that is affordable, locally priced,
  and accessible without dedicated IT support.

MOU-Guru is designed to close this gap, providing a platform that is technically
robust, legally grounded, and operationally relevant to the Kenyan institutional
context.

---

## CHAPTER 3: METHODOLOGY AND SYSTEM DESIGN

### 3.1 Development Methodology

The project is developed using an iterative, Agile-inspired methodology
structured around short build-test-review cycles rather than a single up-front
waterfall design. This choice reflects the exploratory nature of combining three
non-trivial subsystems — AI synthesis, blockchain anchoring, and multi-tenant
access control — where design decisions in one subsystem have downstream
consequences for another.

#### 3.1.1 Iterative Development Approach

Work is organised into vertical feature increments, each of which is taken from
data model, to route/API, to UI, to a manually verified demonstration before the
next increment begins:

- **Sprint 1:** Core authentication, multi-tenancy, and user management
- **Sprint 2:** MOU drafting, template library, and document editor
- **Sprint 3:** Invitation, party management, and identity verification
- **Sprint 4:** E-signature and finalisation workflow
- **Sprint 5:** Blockchain anchoring and verification endpoint
- **Sprint 6:** AI synthesis, RAG pipeline, and legal grounding
- **Sprint 7:** Autonomous obligation engine and reminders
- **Sprint 8:** Notification and billing integration

#### 3.1.2 Risk-First Sequencing

This has allowed early and continuous validation of the riskiest components —
particularly blockchain anchoring and AI-grounded legal analysis — well ahead of
the final evaluation phase, which is consistent with standard Agile risk-first
sequencing.

#### 3.1.3 Continuous Integration

Development is supported by continuous integration practices, including:

- Version control via Git with feature branch workflow
- Automated linting and type checking
- Pre-commit hooks for security scanning
- Automated test execution on each push

### 3.2 Requirements Analysis

Requirements were derived from the problem statement, literature review, and
preliminary needs assessment conducted with potential users, then refined
through the iterative build process.

#### 3.2.1 Functional Requirements

| ID   | Requirement                                                                                                                                                                                                                                                                                                   |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR1  | The system shall support registration of independent tenant organisations, each with isolated departments, users, and MOU records.                                                                                                                                                                            |
| FR2  | The system shall enforce role-based access control with at least the following roles: superadmin, admin, editor, signatory, viewer, and a single-MOU-scoped guest collaborator for external parties.                                                                                                          |
| FR3  | The system shall provide a template library (public, workspace, and personal templates) and a rich-text editor for drafting MOU content in-browser.                                                                                                                                                           |
| FR4  | The system shall provide an AI drafting assistant capable of generating or revising clause text on request, grounded in a retrieval-augmented Kenyan-statute knowledge base.                                                                                                                                  |
| FR5  | The system shall support clause-level negotiation via a "flag clause" mechanism that opens a threaded objection/discussion without locking the whole document.                                                                                                                                                |
| FR6  | The system shall allow a tenant administrator to invite an external party via a unique, single-use invite token delivered by email, SMS, or WhatsApp, with automatic post-signup redirection back to the originating MOU.                                                                                     |
| FR7  | The system shall verify signee identity via SMS one-time password for standard agreements and KRA PIN cross-validation for B2B agreements, with optional biometric KYC for high-trust agreements.                                                                                                             |
| FR8  | The system shall provide a dual-mode electronic signature pad (canvas drawing and typed cursive-font signature) that stores the captured signature as image data bound to the specific clause and timestamp.                                                                                                  |
| FR9  | The system shall broadcast signature events to all active viewers of an MOU in real time.                                                                                                                                                                                                                     |
| FR10 | Upon finalisation, the system shall compute a SHA-256 hash of the canonical MOU payload (content, signatures, and identity records) and anchor that hash to a smart contract on the Polygon network, then expose a public endpoint to re-verify the document's integrity against the anchored hash on demand. |
| FR11 | The system shall automatically extract obligations, milestones, and implied deadlines from the text of a newly finalised MOU and populate a trackable obligation timeline.                                                                                                                                    |
| FR12 | The system shall periodically scan for obligations approaching or past their deadline and dispatch reminders through in-app notification, email, SMS, and calendar export according to user preference.                                                                                                       |
| FR13 | The system shall simulate the legal and financial risk of a missed obligation, citing the specific statutory provision(s) that inform the simulation, and route the resulting brief to the responsible administrator for review.                                                                              |
| FR14 | The system shall support both tiered subscription billing and pay-per-document token-wallet billing via the Safaricom Daraja M-Pesa API, gating document finalisation on successful payment where applicable.                                                                                                 |
| FR15 | The system shall maintain an immutable audit log of every material action (view, edit, flag, sign, finalise) with the acting user, tenant, timestamp, and a structured diff of the change.                                                                                                                    |

#### 3.2.2 Non-Functional Requirements

| ID   | Requirement                                                                                                                                                                                     |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| NFR1 | Tenant data isolation shall be enforced at the application, middleware, and database layers such that no cross-tenant data access is possible even in the event of an application-layer defect. |
| NFR2 | The system shall support at least 100 concurrent users per tenant without degradation of response time below 2 seconds for standard operations.                                                 |
| NFR3 | All API responses shall return within 2 seconds for standard operations under normal load conditions.                                                                                           |
| NFR4 | The system shall be deployable on Deno Deploy's global edge network with automatic regional failover.                                                                                           |
| NFR5 | The system shall degrade gracefully when optional integrations (AI, blockchain, SMS) are not configured, maintaining core drafting and tracking functionality.                                  |
| NFR6 | All API endpoints shall validate input and return structured JSON error responses with appropriate HTTP status codes.                                                                           |
| NFR7 | The system shall maintain an immutable audit trail of every material state change, supporting forensic review.                                                                                  |
| NFR8 | The system shall comply with the Data Protection Act, 2019 (Kenya) requirements for lawful processing, purpose limitation, and security of personal data.                                       |

#### 3.2.3 Role-Based Access Control

| Permission         | Superadmin | Admin | Editor | Signatory | Viewer | Guest |
| ------------------ | ---------- | ----- | ------ | --------- | ------ | ----- |
| Manage tenants     | Yes        | No    | No     | No        | No     | No    |
| Manage departments | Yes        | Yes   | No     | No        | No     | No    |
| Manage users       | Yes        | Yes   | No     | No        | No     | No    |
| Create MOUs        | Yes        | Yes   | Yes    | No        | No     | No    |
| Edit MOUs          | Yes        | Yes   | Yes    | No        | No     | No    |
| Flag clauses       | Yes        | Yes   | Yes    | Yes       | No     | Yes*  |
| Sign MOUs          | Yes        | Yes   | No     | Yes       | No     | No    |
| View MOUs          | Yes        | Yes   | Yes    | Yes       | Yes    | Yes*  |
| View audit logs    | Yes        | Yes   | No     | No        | No     | No    |
| Manage billing     | Yes        | Yes   | No     | No        | No     | No    |

*Guest collaborator access is scoped to a single MOU only.

### 3.3 System Architecture

MOU-Guru follows a layered, edge-native web architecture designed for security,
scalability, and maintainability.

#### 3.3.1 Presentation Layer

The presentation layer is built with Preact "islands" — interactive components
hydrated individually rather than as a single monolithic single-page application
— rendered by the Deno Fresh framework. This approach provides:

- **Progressive Hydration:** Only interactive components are hydrated with
  JavaScript, reducing initial load time.
- **Island Architecture:** Each island is independent, reducing the impact of
  component failures.
- **SEO Friendliness:** Server-rendered content is fully indexable.

The user interface implements a "Brutalist Trust" design system (Navy, Slate,
Bronze) using Tailwind CSS, conveying authority and reliability appropriate for
legal documents.

#### 3.3.2 Application/API Layer

The application/API layer exposes route handlers under a RESTful convention
(e.g., `/api/mou/[id]/finalize`, `/api/mou/[id]/verify-chain`,
`/api/billing/subscribe`) and is where authentication middleware, RBAC checks,
and business logic execute.

**Key Route Groups:**

- `/api/auth/*` — Authentication and session management
- `/api/mou/*` — MOU lifecycle operations (draft, sign, finalise, verify)
- `/api/billing/*` — Subscription and payment processing
- `/api/credibility/*` — Partner and tenant credibility scoring
- `/api/identity/*` — Identity verification and KYC
- `/api/notifications/*` — Notification dispatch
- `/api/search/*` — Semantic search and portfolio analysis

#### 3.3.3 Data Layer

The data layer is Supabase (PostgreSQL), a distributed, PostgreSQL-wire-compatible SQL
database chosen for its native row-level-security support and horizontal
resilience. Key features leveraged include:

- **Row-Level Security:** Database-level tenant isolation.
- **Distributed Transactions:** ACID compliance across nodes.
- **Vector Support:** Support for embedding storage and similarity search.

#### 3.3.4 Specialised Services

Two further specialised services sit alongside the main request/response cycle:

**Blockchain Relayer Service (Ethers.js):** Signs and submits hash-anchoring
transactions on behalf of tenants who hold no cryptocurrency wallet of their
own. The service manages a single relayer wallet that pays gas fees (POL) on
behalf of users when anchoring finalised MOUs.

**Autonomous Engine (MOU-GAE):** Runs on a scheduled cron cycle, independent of
any single user's request, to mine obligations, simulate risk, and draft
renewals. The engine implements four specialised agents coordinated by a central
orchestrator.

#### 3.3.5 Data Isolation Strategy

Tenant isolation is enforced at three independent layers so that a single point
of failure cannot leak data across organisations:

- **Application Layer:** Every data-access function requires a tenant identifier
  as a parameter, which is enforced at compile time by TypeScript.
- **Middleware Layer:** A Fresh middleware intercepts every request, verifies
  the signed JWT, and injects the authenticated user's tenant identifier into
  the request context. This value is never accepted from the URL or request
  body, so it cannot be spoofed by the client.
- **Database Layer:** Supabase row-level security policies provide a final
  backstop that rejects cross-tenant row access even in the event of an
  application-layer defect.

### 3.4 Data Design

The relational schema is organised around the tenant as the root entity, from
which departments, users, and MOUs cascade.

#### 3.4.1 Core Entities

- **tenants** — root entity; each institution is a tenant
- **departments** — organisational units within a tenant
- **app_users** — authenticated users, scoped to a tenant
- **mous** — individual Memoranda of Understanding
- **parties** — external organisations involved in an MOU
- **contacts** — individual people linked to parties
- **mou_parties** — join entity linking MOUs to parties with role and status
- **obligations** — extracted commitments with deadlines
- **milestones** — tracking points within an obligation timeline
- **amendments** — changes proposed to finalised MOUs
- **attachments** — uploaded files linked to MOUs
- **notifications** — in-app notification records
- **reminders** — scheduled reminder dispatch records
- **wallet_transactions** — token-wallet balance changes
- **billing_transactions** — M-Pesa payment records
- **verification_records** — blockchain anchoring receipts
- **invite_tokens** — single-use party invitation tokens
- **audit_logs** — immutable record of every material action
- **legal_statutes** — curated Kenyan statute excerpts (RAG knowledge base)

#### 3.4.2 Cascade Rules

Foreign key constraints are designed so that if a Tenant is deleted, everything
is cleaned up atomically:

```
tenants (DELETE)
  └── departments (CASCADE)
  └── app_users (CASCADE)
  └── mous (CASCADE)
       └── obligations (CASCADE)
       └── milestones (CASCADE)
       └── attachments (CASCADE)
       └── reminders (CASCADE)
```

### 3.5 The AI Synthesis and Legal-Grounding Pipeline

Two AI subsystems operate within MOU-Guru:

#### 3.5.1 Interactive Layer

Responds to a user's in-editor prompts (e.g., drafting a clause) and to semantic
search queries over the MOU corpus using vector embeddings and cosine
similarity.

**Legal RAG Pipeline Sequence:**

1. User submits a query or drafting request
2. System extracts governing law and jurisdiction from MOU context
3. System performs full-text search on `legal_statutes` table
4. Most relevant statutory excerpts are retrieved (top 5)
5. Excerpts are injected into the Gemini prompt
6. Model generates response, citing specific provisions
7. Response is returned to user with citations

#### 3.5.2 Autonomous Layer (MOU-GAE)

Runs unattended on a scheduled cycle through four specialised agents:

- **Legal Risk Assessor:** Evaluates legal exposure of MOU clauses against
  Kenyan statute
- **Contract Drafter:** Generates or revises clause text on request
- **Obligation Miner:** Extracts structured obligations and deadlines from
  signed text
- **Strategic Advisor:** Simulates impact of missed obligations and drafts
  renewal addenda

#### 3.5.3 Agent Constraint Mechanism

Both layers share a single grounding mechanism: before any legal reasoning is
requested from the model, a retrieval step searches a curated, full-text-indexed
table of Kenyan statutory excerpts. Only those retrieved passages — not the
model's own recollection of the law — are injected into the prompt, with the
model required to cite the specific provision it relied upon.

Agents are sandboxed and do not have raw database access. They interact through
strongly typed database tools that restrict operations to safe, auditable
functions. This prevents unconstrained or destructive AI behaviour.

### 3.6 Tools and Technologies

| Layer           | Technology               | Justification                                                    |
| --------------- | ------------------------ | ---------------------------------------------------------------- |
| Frontend        | Preact + Tailwind CSS    | Lightweight, island-based hydration; utility-first styling       |
| Framework       | Deno Fresh 1.7.3         | Server-side rendering, edge-native deployment, TypeScript-native |
| Backend Runtime | Deno v2.x                | Secure by default, native TypeScript, built-in tooling           |
| Database        | Supabase (PostgreSQL)    | PostgreSQL-compatible, distributed, native RLS support           |
| AI Backend      | Google Gemini API        | Multimodal LLM with strong document understanding                |
| Vector Search   | Supabase (PostgreSQL) pgvector | Embedding storage and cosine similarity search              |
| Blockchain      | Polygon (Amoy Testnet)   | Low gas costs, EVM-compatible, public ledger                     |
| Blockchain SDK  | Ethers.js v6             | Industry-standard Ethereum/Polygon interaction library           |
| E-Signature     | Canvas API + Typed fonts | Dual-mode capture without third-party dependency                 |
| SMS Gateway     | Africa's Talking         | Kenyan-based, affordable SMS delivery                            |
| Email           | Resend                   | Transactional email with good deliverability                     |
| Payments        | Safaricom Daraja API     | M-Pesa STK Push for local billing                                |
| Identity        | Smile ID (optional)      | Biometric KYC for high-trust agreements                          |
| Testing         | Deno test + Playwright   | Unit/integration testing + E2E browser testing                   |
| CI/CD           | GitHub Actions           | Automated linting, type checking, deployment                     |

### 3.7 Testing and Evaluation Strategy

The system will be evaluated using a combination of automated and manual
techniques appropriate to a multi-tenant, AI-assisted, blockchain-integrated
platform.

#### 3.7.1 Unit and Integration Testing

Isolated test scripts already exercise core flows such as obligation creation,
tenant-summary aggregation, and the sign-and-finalise pipeline. These will be
expanded into a formal regression suite covering:

- Authentication and authorisation
- MOU CRUD operations
- Signature capture and storage
- Blockchain anchoring and verification
- Obligation extraction and reminder dispatch

#### 3.7.2 End-to-End Testing

Playwright-driven browser tests will exercise the full user journey — draft,
invite, sign, finalise, verify — against a seeded demo tenant. Key test
scenarios include:

- Full MOU lifecycle: draft → invite → sign → finalise → verify
- Multi-party signing workflow
- Identity verification (OTP)
- Payment and billing flow
- Blockchain verification endpoint

#### 3.7.3 Security and Static Analysis

A checklist-driven validation pass (linting, dependency/secret scanning, schema
validation) will run before each milestone commit. A manual penetration-style
review will specifically probe cross-tenant data access:

- Attempt to access another tenant's MOU directly via URL manipulation
- Attempt to forge JWT with different tenant ID
- Attempt SQL injection on search endpoints

#### 3.7.4 AI Output Evaluation

A held-out sample of synthetic and sanitised real MOU text will be run through
the obligation-mining and risk-assessment agents, with extracted obligations and
cited statutes manually checked against:

- Source text for correctness
- Seeded statute database for citation validity
- Professional legal review (where available)

#### 3.7.5 Blockchain Integrity Verification

A test MOU will be finalised, its stored hash independently recomputed, and the
verify-chain endpoint exercised against both:

- An unmodified payload (should confirm integrity)
- A deliberately tampered payload (should detect mismatch)

#### 3.7.6 Usability Evaluation

A small pilot group of representative users (e.g., a university partnerships
office and an external "party" role) will complete a scripted task set, with
System Usability Scale (SUS) feedback collected. Tasks include:

- Create a new MOU from a template
- Invite an external party
- Sign a clause as a signatory
- Finalise an MOU
- Verify a finalised MOU

---

## CHAPTER 4: WORK PLAN, RESOURCES, AND EXPECTED OUTCOMES

### 4.1 Project Status and Work Plan

#### 4.1.1 Current Status

Development began ahead of formal proposal approval on a bootstrapped basis. The
following components are already in a working state:

- Multi-tenant authentication and RBAC
- MOU drafting editor and template library
- Party invitation and identity verification
- Electronic signature and finalisation
- Blockchain anchoring and verification
- Autonomous obligation engine
- Notification and billing integration

The remaining project timeline is therefore weighted toward hardening, formal
testing, evaluation, and academic documentation rather than initial
construction.

#### 4.1.1 Work Plan

| Phase | Activity                                            | Duration    | Status      |
| ----- | --------------------------------------------------- | ----------- | ----------- |
| 1     | Core authentication, multi-tenancy, user management | Weeks 1-3   | Complete    |
| 2     | MOU drafting, template library, document editor     | Weeks 4-6   | Complete    |
| 3     | Invitation, party management, identity verification | Weeks 7-8   | Complete    |
| 4     | E-signature and finalisation workflow               | Weeks 9-11  | Complete    |
| 5     | Blockchain anchoring and verification endpoint      | Weeks 12-13 | Complete    |
| 6     | AI synthesis, RAG pipeline, legal grounding         | Weeks 14-16 | Complete    |
| 7     | Autonomous obligation engine and reminders          | Weeks 17-19 | Complete    |
| 8     | Notification and billing integration                | Weeks 20-21 | Complete    |
| 9     | Security hardening and performance testing          | Weeks 22-23 | In Progress |
| 10    | Usability testing and evaluation                    | Weeks 24-25 | Pending     |
| 11    | Documentation and report writing                    | Weeks 26-28 | Pending     |
| 12    | Final review and submission                         | Weeks 29-30 | Pending     |

### 4.2 Resource Requirements

The project is deliberately built on tools with generous free tiers so that it
remains reproducible on a student budget, with clearly identified paid
dependencies for anything that must run against live third-party services during
evaluation.

| Resource             | Purpose                         | Cost                     |
| -------------------- | ------------------------------- | ------------------------ |
| Supabase             | Database (free serverless tier) | Free                     |
| Deno Deploy          | Edge-native hosting             | Free tier                |
| Google Gemini API    | AI inference                    | Free tier (rate-limited) |
| Polygon Amoy Testnet | Blockchain anchoring            | Free (testnet POL)       |
| Africa's Talking     | SMS delivery                    | KES 0.50/SMS             |
| Resend               | Transactional email             | Free tier (100/day)      |
| Safaricom Daraja     | M-Pesa STK Push                 | Pay-per-transaction      |
| GitHub               | Version control and CI/CD       | Free tier                |
| Smile ID             | Biometric KYC (optional)        | Pay-per-verification     |

### 4.3 Expected Deliverables

**Functional Application:**

- A working, deployed instance of MOU-Guru demonstrating the complete MOU
  lifecycle for at least one pilot tenant.
- Accessible via a public URL (Deno Deploy).

**System Design Package:**

- Entity-relationship diagram.
- Architecture diagram (layered architecture view).
- Sequence diagrams for the drafting, signing, and verification flows.
- Database schema documentation.

**Automated Test Suite:**

- Unit tests covering core business logic.
- Integration tests covering API endpoints.
- End-to-end browser tests covering full user journeys.
- Documented pass rate against functional requirements.

**Evaluation Report:**

- AI obligation extraction accuracy results.
- Blockchain tamper-detection correctness results.
- System Usability Scale results from pilot testing.
- Security assessment results.

**Complete Project Report:**

- Full academic report covering all standard chapters.
- Introduction and background.
- Literature review.
- Methodology and system design.
- Implementation.
- Testing and evaluation.
- Results and discussion.
- Conclusion and recommendations.

### 4.4 Significance and Beneficiaries

If successful, MOU-Guru offers direct value to several beneficiary groups:

#### 4.4.1 Institutional Partnerships and Legal Offices

Universities, government ministries, and NGOs gain a single source of truth for
active agreements and automated alerts ahead of renewal or obligation deadlines,
reducing the operational risk of silently lapsed commitments.

**Expected Benefits:**

- Reduced administrative burden (estimated 70% reduction in manual MOU tracking
  effort).
- Improved compliance through automated reminders.
- Enhanced portfolio visibility across all agreements.
- Strengthened trust with partner institutions.

#### 4.4.2 External Partner Organisations

External parties benefit from a lighter-weight, verifiable signing experience
that does not require them to hold their own blockchain wallet or specialised
software.

**Expected Benefits:**

- Streamlined signing process.
- Independent verification of document integrity.
- Reduced dispute risk.

#### 4.4.3 The Broader Academic and Technical Community

The project contributes a documented, reproducible pattern — RAG-grounded legal
AI paired with human-in-the-loop review and independent blockchain verification
— that other student and industry projects addressing legal-technology problems
in resource-constrained, high-compliance environments can build upon.

**Expected Contributions:**

- A reference implementation of RAG for Kenyan legal AI.
- A documented approach to multi-tenant SaaS for legal applications.
- A practical pattern for blockchain verification of institutional documents.

#### 4.4.4 Kenyan Digital Economy

The project contributes to Kenya's digital economy and Vision 2030 aspirations
around e-government and paperless institutional processes.

**Expected Contributions:**

- Reduced reliance on paper-based processes.
- Strengthened digital trust infrastructure.
- Demonstration of locally developed, globally relevant technology.

---

## REFERENCES

Béchard, P. and Marquez Ayala, O. (2024) 'Reducing hallucination in structured
outputs via Retrieval-Augmented Generation', arXiv preprint arXiv:2404.08189.
Available at: https://arxiv.org/abs/2404.08189 (Accessed: 20 July 2026).

Constitution of Kenya (2010) Republic of Kenya. Nairobi: Government Printer.

Data Protection Act, No. 24 of 2019 (2019) Republic of Kenya. Nairobi:
Government Printer.

DocuSign, Inc. (2026) DocuSign CLM product documentation. Available at:
https://www.docusign.com (Accessed: 20 July 2026).

Ironclad, Inc. (2026) Ironclad contract lifecycle management platform. Available
at: https://ironcladapp.com (Accessed: 20 July 2026).

Kenya Information and Communications Act, No. 2 of 1998 (as amended) Republic of
Kenya. Nairobi: Government Printer.

Law of Contract Act, Cap. 23 (1961) Laws of Kenya. Nairobi: Government Printer.

LegalForms (2026) Kenyan legal document automation platform. Available at:
https://legalforms.co.ke (Accessed: 20 July 2026).

Magesh, V., Surani, F., Dahl, M., Suzgun, M., Manning, C.D. and Ho, D.E. (2025)
'Hallucination-Free? Assessing the Reliability of Leading AI Legal Research
Tools', Journal of Empirical Legal Studies. Available at:
https://onlinelibrary.wiley.com/doi/full/10.1111/jels.12413 (Accessed: 20 July
2026).

'Notarizer: A new approach to perform notarization through blockchain' (2024)
IEEE Conference Publication. Available at:
https://ieeexplore.ieee.org/document/10616496/ (Accessed: 20 July 2026).

'Blockchain-Based Autonomous Notarization System Using National eID Card' (2022)
ResearchGate. Available at: https://www.researchgate.net/publication/362811125
(Accessed: 20 July 2026).

OWASP Foundation (2021) OWASP Top Ten Web Application Security Risks. Available
at: https://owasp.org/www-project-top-ten/ (Accessed: 20 July 2026).

PandaDoc, Inc. (2026) PandaDoc document automation platform. Available at:
https://www.pandadoc.com (Accessed: 20 July 2026).

Public Procurement and Asset Disposal Act, No. 33 of 2015 (2015) Republic of
Kenya. Nairobi: Government Printer.

Sommerville, I. (2016) Software Engineering. 10th edn. Harlow: Pearson
Education.

WakiliCMS (2026) Law firm practice management software for Kenya and Africa.
Available at: https://wakilicms.com (Accessed: 20 July 2026).

---

## APPENDICES

### Appendix A: Preliminary Needs Assessment Questionnaire

_(To be included: the questionnaire used for the preliminary needs assessment
with Kenyan institutions)_

### Appendix B: System Usability Scale (SUS) Instrument

_(To be included: the SUS instrument used for usability evaluation)_

### Appendix C: Sample MOU Templates

_(To be included: sample MOU templates used in the template library)_

### Appendix D: Smart Contract Code

_(To be included: the Solidity smart contract code for MouRegistry)_
