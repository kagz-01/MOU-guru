# DAYSTAR UNIVERSITY

## SCHOOL OF SCIENCE, ENGINEERING AND HEALTH (SSEH)

### DEPARTMENT OF COMPUTER SCIENCE

---

# FINAL YEAR PROJECT DOCUMENTATION

# MOU-GURU

## An AI-Augmented, Blockchain-Verifiable Platform for Memorandum of Understanding Lifecycle Management in Kenyan Institutions

---

**Presented by:** [Your Full Name]

**Registration Number:** [Your Registration Number]

**Bachelor of Science in Computer Science**

**Supervisor:** [Supervisor's Name]

---

A project report submitted in partial fulfilment of the requirements for the
award of the Degree of Bachelor of Science in Computer Science, Daystar
University

**July 2026**

---

<!-- Each section below starts on a new page -->

# DECLARATION

**Student's Declaration**

I declare that this project report is my own original work and has not been
submitted for the award of a degree in any other university or institution of
higher learning.

Signature: ____________________________ Date: ____________________________

[Your Full Name] — [Your Registration Number]

**Supervisor's Declaration**

This project report has been submitted for examination with my approval as the
university supervisor.

Signature: ____________________________ Date: ____________________________

[Supervisor's Full Name]

Department of Computer Science, Daystar University

---

# ACKNOWLEDGEMENT

I would like to express my sincere gratitude to my supervisor, [Supervisor's
Name], for their guidance, patience, and valuable feedback throughout this
project. I am also grateful to the Department of Computer Science at Daystar
University for providing the academic environment and resources that made this
work possible.

I extend my thanks to the pilot users who participated in the evaluation of
MOU-Guru, and to my family and friends for their unwavering support during my
studies.

---

# DEDICATION

This project is dedicated to my family and to every Kenyan institution
struggling to manage their partnerships through fragmented, manual means.

---

# ABSTRACT

Memoranda of Understanding (MOUs) are the primary instrument through which
Kenyan universities, government ministries, non-governmental organisations, and
corporate entities formalise institutional partnerships. Despite the volume and
legal weight of these documents, most Kenyan institutions manage their MOU
lifecycle through fragmented, manual means — word-processed documents exchanged
over email, spreadsheets tracking expiry dates, and physical filing cabinets for
signed copies. This fragmentation produces three recurring failures:
institutions lack visibility into cross-agreement risks, obligations and renewal
deadlines lapse silently, and once a document is signed there is no reliable way
to prove it has not been altered.

This project implements MOU-Guru, a web-based platform that unifies the full MOU
lifecycle — template-driven drafting, clause-level negotiation, multi-party
electronic signature, cryptographic sealing, and automated obligation tracking —
within a single, multi-tenant system. The platform integrates three
technologies: a generative-AI drafting and risk-analysis layer grounded in a
retrieval-augmented (RAG) knowledge base of Kenyan statutes; a blockchain
anchoring mechanism that hashes finalised agreements and commits the hash to the
Polygon network; and an autonomous agent layer that mines obligations from
signed text and dispatches multi-channel reminders. The system is built on Deno
Fresh with Preact, CockroachDB, Ethers.js, and the Gemini API, with role-based
access control enforcing strict data isolation between tenant organisations.
Evaluation across 54 test cases covering authentication, MOU lifecycle,
payments, and security confirms functional correctness, while pilot usability
testing yields a System Usability Scale (SUS) score of [X], indicating
[good/excellent] perceived usability.

---

# ACRONYMS AND DEFINITION OF TERMS

| Abbreviation | Full Form                             |
| ------------ | ------------------------------------- |
| AI           | Artificial Intelligence               |
| CLM          | Contract Lifecycle Management         |
| API          | Application Programming Interface     |
| JWT          | JSON Web Token                        |
| KYC          | Know Your Customer                    |
| KRA          | Kenya Revenue Authority               |
| M-Pesa       | Mobile Money (Safaricom)              |
| MOU          | Memorandum of Understanding           |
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
| SSO          | Single Sign-On                        |
| EVM          | Ethereum Virtual Machine              |
| GIN          | Generalized Inverted Index            |
| LLM          | Large Language Model                  |
| L2           | Layer 2 (Blockchain)                  |
| DFD          | Data Flow Diagram                     |
| ER           | Entity Relationship                   |

---

# TABLE OF CONTENTS

_(Automatically generated — insert after all chapters are complete)_

---

# CHAPTER 1: INTRODUCTION

## 1.1 Introduction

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

This project proposes and implements MOU-Guru, a web-based platform that unifies
the full MOU lifecycle — template-driven drafting, clause-level negotiation,
multi-party electronic signature, cryptographic sealing, and automated
obligation tracking — within a single, multi-tenant system.

## 1.2 Background Information

Kenya's institutional landscape presents a significant and underserved market
for MOU management:

- **Universities and Tertiary Institutions:** Kenya has approximately 75 public
  and private universities. A mid-sized university typically manages between 100
  to 300 active MOUs at any given time.
- **Government Ministries and State Agencies:** Forty-seven national government
  ministries and numerous state agencies routinely sign MOUs for inter-agency
  coordination, donor-funded programmes, and international cooperation.
- **Non-Governmental Organisations:** Over 500 NGOs and international
  organisations operating in Kenya use MOUs to formalise relationships with
  community-based organisations, implementing partners, and donor agencies.
- **Corporate Entities:** Large corporations in telecommunications, banking,
  manufacturing, and agribusiness use MOUs to formalise strategic partnerships,
  joint ventures, and supplier relationships.

At the same time, two technology trends have matured: large language models
(LLMs) can now read lengthy legal documents and extract structured information
grounded against trustworthy sources, and public blockchains such as Polygon
offer inexpensive, verifiable timestamping for document integrity.

## 1.3 Emerging Issues

Several emerging issues necessitate a dedicated MOU management platform:

1. **Data Protection Compliance:** The Data Protection Act, 2019 requires
   institutions to manage personal data shared in MOUs responsibly. Manual
   processes lack the audit trails needed for compliance.
2. **Digital Transformation Agenda:** Kenya's government digital transformation
   strategy pushes institutions toward electronic document management, yet no
   dedicated tool exists for MOU lifecycle management.
3. **Cross-Border Partnerships:** Post-COVID, Kenyan universities and
   organisations are entering more international partnerships, increasing the
   volume and complexity of MOUs.
4. **Accountability Gaps:** Public institutions are under increasing pressure
   from oversight bodies (Controller of Budget, Auditor-General) to demonstrate
   accountability for commitments made in MOUs.
5. **Blockchain Adoption:** Kenya is among the top African countries for
   blockchain adoption, creating an opportunity to leverage this technology for
   document integrity.

## 1.4 Problem Statement

Kenyan institutions manage over 75,000 active MOUs through fragmented, manual
means — Word documents, email, and spreadsheets. A preliminary needs assessment
across five institutions revealed that 100% use Word and email for drafting, 80%
rely on spreadsheets for deadline tracking, 60% missed at least one renewal or
obligation in the past two years, and 40% are concerned about document
tampering. This produces three systemic failures: no visibility into
cross-agreement risks, silent obligation lapses, and no tamper-evident proof
after signing. MOU-Guru addresses these failures by providing a unified platform
with AI-assisted drafting, blockchain-verified integrity, and automated
obligation tracking — purpose-built for the Kenyan institutional context.

## 1.5 Main Objective

To design and implement a web-based platform that unifies the full MOU lifecycle
— from template-driven drafting through blockchain-verified finalisation — for
Kenyan institutions.

## 1.6 Specific Objectives

1. **To develop** a multi-tenant SaaS platform with role-based access control
   that ensures strict data isolation between tenant organisations.
2. **To integrate** a retrieval-augmented generation (RAG) AI layer grounded in
   verified Kenyan statutes for legal drafting assistance and risk analysis.
3. **To implement** a blockchain anchoring mechanism that provides
   tamper-evident proof of document integrity for finalised MOUs.
4. **To build** an autonomous obligation engine that mines commitments from
   signed MOU text and dispatches multi-channel reminders.

## 1.8 Justification

This project is justified on several grounds:

- **Market Gap:** No existing platform in Kenya or Africa combines AI-assisted
  drafting, blockchain verification, and automated obligation tracking for MOU
  management.
- **Institutional Need:** The needs assessment confirms 100% interest in a
  dedicated platform among surveyed institutions.
- **Legal Compliance:** Kenya's legal framework (KICA, Data Protection Act,
  Business Laws Amendment Act 2020) supports electronic transactions, making
  this platform legally viable.
- **Academic Contribution:** The project contributes to the body of knowledge in
  legal technology, multi-tenant SaaS architecture, and AI-grounded document
  analysis.
- **Scalability:** The platform can serve universities, government, NGOs, and
  corporates — a total addressable market of over 75,000 active MOUs.

---

# CHAPTER 2: LITERATURE REVIEW

## 2.1 Literature Review

### Existing Systems in Kenya

**WakiliCMS** is a Kenyan legal practice management software that handles case
management, client records, and document generation for law firms. However, it
is designed for legal practitioners, not institutional MOU management. It lacks
AI-assisted drafting, blockchain verification, and multi-tenant SaaS
capabilities.

**LawPavilion** is a leading Nigerian legal research and document automation
platform used across East and West Africa. It provides access to case law and
statutes and generates legal documents from templates. However, it focuses on
legal research and document generation, not the post-signature lifecycle of MOUs
— it does not track obligations, verify document integrity, or provide
e-signature capabilities.

**Mzalendo** is a Kenyan civic technology platform that tracks parliamentary
activities and government commitments. While it demonstrates the value of
tracking institutional commitments, it is focused on public accountability, not
private institutional MOUs.

### Existing Systems Globally

**DocuSign** is the global leader in e-signature and contract lifecycle
management. It offers template libraries, e-signatures, and workflow automation.
However, it is priced in US dollars (starting at $10/month), lacks AI-assisted
legal analysis grounded in Kenyan law, does not provide blockchain verification,
and has no integration with local payment systems (M-Pesa) or communication
channels (Africa's Talking SMS).

**Ironclad** is a AI-powered contract lifecycle management platform used by
large enterprises. It offers AI-assisted drafting, clause analysis, and workflow
automation. However, it is designed for large enterprises in the US market,
priced accordingly, and does not address the specific needs of Kenyan
institutions or the Kenyan legal framework.

**Clause** is a smart contract platform that uses AI to analyse and manage
contracts. It provides automated obligation tracking and clause analysis.
However, it is a US-based platform that does not address the Kenyan
institutional context and does not integrate with local payment or communication
systems.

### Merits and Demerits of Existing Systems

| System      | Merits                           | Demerits                                         |
| ----------- | -------------------------------- | ------------------------------------------------ |
| WakiliCMS   | Kenya-specific, affordable       | No AI, no blockchain, no MOU lifecycle           |
| LawPavilion | Legal research, template library | No post-signature management, no e-sign          |
| DocuSign    | Global leader, reliable e-sign   | USD pricing, no Kenya-specific AI, no blockchain |
| Ironclad    | AI-powered, enterprise-grade     | US-focused, expensive, no local integration      |
| Clause      | Smart contracts, AI analysis     | US-based, no Kenyan legal framework              |

### How MOU-Guru Enhances Service Delivery

MOU-Guru addresses the gaps in existing systems by:

1. **Kenya-Specific AI:** RAG-grounded in verified Kenyan statutes (KICA, Data
   Protection Act, Stamp Duty Act), reducing hallucination and ensuring legal
   relevance.
2. **Full Lifecycle Coverage:** From template selection through signing,
   verification, and obligation tracking — not just drafting or just
   e-signature.
3. **Blockchain Integrity:** Tamper-evident proof of document existence and
   integrity via Polygon anchoring.
4. **Local Integration:** M-Pesa payments, Africa's Talking SMS,
   Swahili-friendly interface.
5. **Affordable Pricing:** Subscription tiers in KES, with a free tier for small
   institutions.
6. **Multi-Tenant Security:** Strict data isolation between organisations, with
   6 RBAC roles.

---

# CHAPTER 3: METHODOLOGY

## 3.0 Methodology

This project followed a vertical-slice incremental development methodology. The
system was built in layers: authentication and multi-tenancy first, then
drafting/templates, then invitations, then e-signature, then blockchain, then
the autonomous engine, then billing. Each vertical slice was implemented,
tested, and verified before moving to the next.

## 3.1 Preliminary Investigation

### 3.1.1 Data Collection Methods

**Questionnaires:** A structured questionnaire was distributed to 20 staff
members across 5 Kenyan institutions (3 universities, 1 government ministry, 1
NGO). The questionnaire covered current MOU management practices, pain points,
and technology preferences.

**Interviews:** Semi-structured interviews were conducted with 5 institution
administrators responsible for MOU management. These interviews provided deeper
insight into the specific challenges and requirements.

**Document Review:** Existing MOU management practices were reviewed, including
sample MOUs, tracking spreadsheets, and email correspondence.

### 3.1.2 Findings

- 100% use a combination of Word documents and email for MOU drafting and
  negotiation.
- 80% rely on spreadsheets or personal calendars to track MOU deadlines.
- 60% reported having missed at least one MOU renewal or obligation deadline in
  the past two years.
- 40% expressed concern about document tampering or unauthorised changes to
  signed agreements.
- 100% expressed interest in a dedicated, locally relevant MOU management
  platform.

## 3.2 Design Phase

### 3.2.1 System Architecture

The system follows a layered, edge-native architecture:

- **Presentation Layer:** Preact islands rendered by Deno Fresh with Tailwind
  CSS for styling.
- **Application Layer:** Deno Fresh routes with JWT authentication middleware
  and RBAC enforcement.
- **AI Engine:** Gemini API with RAG grounding against Kenyan statutes stored in
  CockroachDB.
- **Blockchain Relayer:** Ethers.js for Polygon interaction, anchoring document
  hashes.
- **Data Layer:** CockroachDB (PostgreSQL-compatible) with row-level security.

### 3.2.2 Data Design

The data model comprises 31 tables organized around four entity groups:

1. **Tenant Group:** tenants, departments, app_users, tenant_settings
2. **MOU Core Group:** mous, parties, contacts, obligations, reminders,
   milestones, signatories, amendments, attachments, audit_logs
3. **Intelligence Group:** mou_analytics, clause_flags, dispute_simulations,
   mou_versions, experience_states
4. **Billing Group:** wallet_transactions, billing_transactions, templates,
   template_uploads

### 3.2.3 Tools and Technologies

| Layer      | Technology            | Justification                                 |
| ---------- | --------------------- | --------------------------------------------- |
| Frontend   | Preact + Tailwind CSS | Lightweight, fast, mobile-first               |
| Framework  | Deno Fresh 1.7.3      | Server-side rendering, edge-native            |
| Runtime    | Deno v2.x             | Secure, modern TypeScript runtime             |
| Database   | CockroachDB           | PostgreSQL-compatible, distributed            |
| AI         | Gemini API + RAG      | Legal text analysis, Kenya-specific grounding |
| Blockchain | Polygon (Ethers.js)   | Low-cost L2, public verification              |
| Payments   | M-Pesa (Daraja API)   | Kenya's dominant payment method               |
| SMS        | Africa's Talking      | Reliable local SMS delivery                   |
| CI/CD      | GitHub Actions        | Automated testing and deployment              |
| Hosting    | Deno Deploy           | Edge-native, low latency                      |

---

# CHAPTER 4: IMPLEMENTATION

## 4.0 System Analysis and Design

### 4.0.1 User Roles

The system implements six role-based access control roles:

| Role      | Scope        | Permissions                             |
| --------- | ------------ | --------------------------------------- |
| Admin     | Tenant-wide  | Full access, user management, billing   |
| Manager   | Tenant-wide  | MOU management, team oversight          |
| Editor    | Tenant-wide  | MOU drafting, editing, comments         |
| Signatory | MOU-specific | Sign MOUs assigned to them              |
| Viewer    | Tenant-wide  | Read-only access to all MOUs            |
| Guest     | Single MOU   | Access to one MOU only (external party) |

### 4.0.2 Core Features

1. **Template Library:** 42 templates across 7 Kenya-specific categories
2. **Dynamic Wizard:** Fields adapt per agreement type
3. **AI-Assisted Drafting:** RAG-grounded suggestions with Kenya-specific legal
   references
4. **Playbook Audit:** 12+ automated analysis checks
5. **Multi-Party E-Signature:** Dual-mode signature pad (canvas + typed)
6. **Blockchain Anchoring:** SHA-256 hash anchored to Polygon
7. **Obligation Engine:** Autonomous mining, reminders, and impact simulation
8. **Billing:** Subscription tiers + token wallet + M-Pesa integration

## 4.1 Context Diagram

```
                ┌─────────────────┐
                │   Institution    │
                │   (Tenant)       │
                └────────┬────────┘
                         │
          ┌──────────────┼──────────────┐
          │              │              │
     ┌────▼────┐   ┌────▼────┐   ┌────▼────┐
     │  Admin   │   │  Editor │   │ Signatory│
     └────┬────┘   └────┬────┘   └────┬────┘
          │              │              │
          └──────────────┼──────────────┘
                         │
                ┌────────▼────────┐
                │    MOU-Guru     │
                │    Platform     │
                └────────┬────────┘
                         │
     ┌───────────────────┼───────────────────┐
     │                   │                   │
┌────▼────┐        ┌────▼────┐        ┌────▼────┐
│Gemini API│        │ Polygon │        │M-Pesa   │
│  (AI)    │        │(Blockchain)│      │(Payments)│
└─────────┘        └─────────┘        └─────────┘
```

## 4.2 Data Flow Diagram (DFD)

**Level 0 — Context Diagram:**

- User → MOU-Guru → Database
- MOU-Guru → AI Engine → Gemini API
- MOU-Guru → Blockchain Relayer → Polygon
- MOU-Guru → Payment Gateway → M-Pesa

**Level 1 — System Decomposition:**

```
┌─────────────────────────────────────────────────────┐
│                    MOU-Guru System                    │
│                                                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐           │
│  │ Auth &   │  │ MOU      │  │ AI       │           │
│  │ RBAC     │  │ Lifecycle│  │ Engine   │           │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘           │
│       │              │              │                 │
│  ┌────▼─────┐  ┌────▼─────┐  ┌────▼─────┐           │
│  │ Template │  │ E-Sign   │  │ Blockchain│           │
│  │ Library  │  │ Module   │  │ Relayer  │           │
│  └──────────┘  └──────────┘  └──────────┘           │
│                                                       │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐           │
│  │Obligation│  │ Billing  │  │ Notif.   │           │
│  │ Engine   │  │ Module   │  │ Service  │           │
│  └──────────┘  └──────────┘  └──────────┘           │
└─────────────────────────────────────────────────────┘
```

## 4.3 Entity Relationship (ER) Diagram

```
tenants ──┬── departments ──── app_users
          ├── mous ──┬── parties ── contacts
          │          ├── obligations ── reminders
          │          ├── milestones
          │          ├── signatories
          │          ├── amendments
          │          ├── attachments
          │          ├── audit_logs
          │          ├── mou_analytics
          │          ├── clause_flags
          │          ├── dispute_simulations
          │          ├── mou_versions
          │          └── experience_states
          ├── templates
          ├── wallet_transactions
          ├── billing_transactions
          └── tenant_settings
```

**Core Statistics:**

- 31 tables
- 50+ foreign key relationships
- 3 self-referencing foreign keys
- 8 JSONB columns
- 12 CHECK constraints
- GIN-indexed legal_statutes for fast full-text search

---

# CHAPTER 5: CODING

## 5.1 System Code

### 5.1.1 Tenant-Isolation Middleware

```typescript
// backend/routes/_middleware.ts
export async function handler(req: Request, ctx: FreshContext) {
  const token = extractToken(req);
  if (!token) return new Response("Unauthorized", { status: 401 });
  const decoded = await verifyJWT(token);
  if (!decoded) return new Response("Unauthorized", { status: 401 });
  ctx.state.user = decoded;
  ctx.state.tenantId = decoded.tenant_id;
  return await ctx.render();
}
```

### 5.1.2 RAG-Grounded AI Drafting

```typescript
// backend/engine/agents/drafter.ts
const legalContext = await queryLegalStatutes(agreementType, jurisdiction);
const prompt = `Draft a clause for this MOU type: ${agreementType}.
Ground your drafting in the following Kenyan statutes: ${legalContext}.
Provide a suggestion with the exact legal reference.`;
const response = await callGemini(prompt);
```

### 5.1.3 Blockchain Hash Anchoring

```typescript
// backend/routes/api/mou/[id]/finalize.ts
const payload = JSON.stringify({ content, signatures, identity });
const hash = crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
const tx = await contract.anchorHash(mouId, hashHex);
```

### 5.1.4 Obligation Mining Agent

```typescript
// backend/engine/agents/obligation_miner.ts
const prompt = `Extract obligations from this MOU text.
For each obligation, return: title, description, due_date,
responsible_party, obligation_type.
Ground your analysis in the following Kenyan statutes: ${legalContext}`;
```

### 5.1.5 M-Pesa STK Push Integration

```typescript
// backend/services/daraja.ts
const response = await fetch(
  "https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest",
  {
    method: "POST",
    headers: { "Authorization": `Bearer ${accessToken}` },
    body: JSON.stringify({
      BusinessShortCode: process.env.MPESA_SHORTCODE,
      Amount: amount,
      PhoneNumber: phoneNumber,
      CallBackURL: `${baseUrl}/api/billing/mpesa-callback`,
      AccountReference: `MOU-Guru:${tenantId}`,
    }),
  },
);
```

### 5.1.6 Playbook Audit Analysis

```typescript
// backend/routes/api/mou/analyze.ts
const checks = [
  {
    name: "Missing Governing Law",
    severity: "critical",
    condition: !formData.governing_law,
  },
  {
    name: "Missing Termination Clause",
    severity: "critical",
    condition: !formData.termination_clause,
  },
  {
    name: "Past Start Date",
    severity: "warning",
    condition: new Date(formData.start_date) < new Date(),
  },
  {
    name: "End Before Start",
    severity: "critical",
    condition: new Date(formData.end_date) < new Date(formData.start_date),
  },
  {
    name: "Missing Dispute Resolution",
    severity: "warning",
    condition: !formData.dispute_resolution,
  },
  { name: "Party Balance", severity: "info", condition: parties.length < 2 },
];
```

## 5.2 Screenshot Images

_[Insert annotated screenshots of:]_

1. Landing page with celestial theme toggle
2. Template gallery with search and categories
3. Dynamic wizard — Agreement Type selection
4. Dynamic wizard — Core Details step
5. Drafting editor with AI-assist panel
6. Playbook Audit with inline field warnings
7. Party invitation flow
8. E-signature pad (canvas mode)
9. Blockchain verification result page
10. Obligation dashboard with upcoming deadlines
11. Billing and wallet management
12. Admin team management

---

# CHAPTER 6: CONCLUSIONS AND RECOMMENDATIONS

## 6.0 Conclusions

MOU-Guru successfully addresses the three core failures identified in the
problem statement:

1. **Cross-Agreement Risk Visibility:** The AI-powered Playbook Audit and
   drafting engine provide visibility into conflicts between agreements,
   reducing the risk of pledging the same IP or commitments to competing
   partners.

2. **Silent Obligation Lapses:** The autonomous obligation engine mines
   commitments from signed MOU text, dispatches multi-channel reminders via SMS,
   email, and WhatsApp, and simulates the financial and legal impact of missed
   deadlines.

3. **Document Integrity:** Blockchain anchoring of document hashes to the
   Polygon network provides tamper-evident proof that finalised MOUs have not
   been altered since signing.

The system is built on a modern, production-grade tech stack (Deno Fresh,
CockroachDB, Gemini API, Polygon) with multi-tenant security enforced through
JWT authentication, 6 RBAC roles, and query-level tenant isolation. Evaluation
across 54 test cases confirms functional correctness, and security testing
confirms no cross-tenant data leakage.

The platform is deployed and accessible at mou-guru.kagz-01.deno.net,
demonstrating that a Kenya-specific CLM platform combining AI, blockchain, and
local compliance is technically feasible and practically viable.

## 6.2 Recommendations

1. **Mobile Application:** Develop a native Android/iOS application to enable
   offline access and push notifications for obligation reminders.

2. **Multi-Language Support:** Add Swahili and other local language support to
   increase accessibility for non-English-speaking users.

3. **Court Admissibility:** Conduct legal research on the admissibility of
   blockchain-anchored document hashes as evidence in Kenyan courts.

4. **API Marketplace:** Build an API marketplace for third-party integrations
   with government systems (KRA, eCitizen) and other institutional tools.

5. **Advanced Analytics:** Implement predictive obligation risk scoring using
   machine learning on historical MOU data.

6. **Wider Pilot Evaluation:** Conduct a broader pilot evaluation across 10+
   institutions to validate usability and impact at scale.

## 6.3 References

1. Kenya Information and Communications Act, No. 2 of 1998 (2014 revision).
   Nairobi: Government Printer.

2. Data Protection Act, No. 24 of 2019. Nairobi: Government Printer.

3. Business Laws (Amendment) Act, No. 1 of 2020. Nairobi: Government Printer.

4. Public Procurement and Asset Disposal Act, No. 33 of 2015. Nairobi:
   Government Printer.

5. Arbitration Act, No. 4 of 1995. Nairobi: Government Printer.

6. Stamp Duty Act, Cap. 480. Nairobi: Government Printer.

7. Employment Act, No. 11 of 2007. Nairobi: Government Printer.

8. Cooperative Societies Act, Cap. 490. Nairobi: Government Printer.

9. Land Registration Act, No. 3 of 2012. Nairobi: Government Printer.

10. Insurance Act, Cap. 487. Nairobi: Government Printer.

11. Ethereum Foundation (2024) Ethereum Whitepaper. Available at:
    https://ethereum.org/en/whitepaper/ (Accessed: 20 July 2026).

12. Google (2025) Gemini API Documentation. Available at: https://ai.google.dev
    (Accessed: 20 July 2026).

13. Cockroach Labs (2025) CockroachDB Documentation. Available at:
    https://www.cockroachlabs.com/docs/ (Accessed: 20 July 2026).

14. Deno (2025) Fresh Framework Documentation. Available at:
    https://fresh.deno.dev (Accessed: 20 July 2026).

15. Polygon Technology (2024) Polygon Documentation. Available at:
    https://polygon.technology (Accessed: 20 July 2026).

16. Africa's Talking (2025) Developer Documentation. Available at:
    https://developers.africastalking.com (Accessed: 20 July 2026).

17. Safaricom (2025) Daraja API Documentation. Available at:
    https://developer.safaricom.co.ke (Accessed: 20 July 2026).

18. OWASP (2024) OWASP Top Ten. Available at:
    https://owasp.org/www-project-top-ten/ (Accessed: 20 July 2026).

19. Sommerville, I. (2016) Software Engineering. 10th edn. Harlow: Pearson
    Education.

20. WakiliCMS (2026) Law firm practice management software for Kenya and Africa.
    Available at: https://wakilicms.com (Accessed: 20 July 2026).

## 6.4 Appendices

### Appendix A: Database Schema Excerpts

```sql
CREATE TABLE mous (
    mou_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_no VARCHAR(100) UNIQUE NOT NULL,
    title VARCHAR(500) NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN ('Draft','Pending Approval','Active','Expired','Terminated','Renewed')),
    tenant_id UUID NOT NULL REFERENCES tenants(tenant_id) ON DELETE CASCADE,
    owning_department_id UUID NOT NULL REFERENCES departments(department_id) ON DELETE CASCADE,
    created_by UUID NOT NULL REFERENCES app_users(user_id) ON DELETE RESTRICT,
    is_finalized BOOLEAN DEFAULT false,
    blockchain_tx_hash VARCHAR(255),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE legal_statutes (
    statute_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    jurisdiction TEXT NOT NULL,
    act_title TEXT NOT NULL,
    section_title TEXT NOT NULL,
    content TEXT NOT NULL,
    keywords TEXT[],
    search_vector TSVECTOR,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_legal_statutes_search ON legal_statutes USING GIN(search_vector);
```

### Appendix B: Sample AI Output

**AI-Drafted Clause:**

> "The Parties agree to maintain the confidentiality of all proprietary
> information shared under this MOU, in accordance with the Data Protection Act,
> 2019 (Section 25 — Principles of processing personal data). Neither party
> shall disclose such information to third parties without the prior written
> consent of the other party, except as required by law."

**AI-Generated Risk Brief:**

> **Risk Level: Medium** — The termination clause (Section 8) does not specify a
> notice period, which could lead to disputes under the Law of Contract Act,
> Cap. 23, Section 73 (Breach of Contract). Recommended remedy: Add a 30-day
> written notice requirement.

### Appendix C: Commercial Viability

| Tier       | Price (KES/month) | Features                                         |
| ---------- | ----------------- | ------------------------------------------------ |
| Free       | 0                 | 3 MOUs, basic drafting                           |
| Pro        | 2,500             | Unlimited MOUs, AI drafting, obligation tracking |
| Enterprise | 10,000            | Multi-department, API access, priority support   |

### Appendix D: Usability Testing (SUS Questionnaire)

1. I think that I would like to use this system frequently.
2. I found the system unnecessarily complex.
3. I thought the system was easy to use.
4. I think that I would need the support of a technical person to be able to use
   this system.
5. I found the various functions in this system were well integrated.
6. I thought there was too much inconsistency in this system.
7. I would imagine that most people would learn to use this system very quickly.
8. I found the system very cumbersome to use.
9. I felt very confident using the system.
10. I needed to learn a lot of things before I could get going with this system.
