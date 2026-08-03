# FYP Presentation Script — MOU-Guru

## Presentation Structure (As Per Supervisor's Outline)

---

## SLIDE 1: Title Slide

- MOU-GURU
- An AI-Augmented, Blockchain-Verifiable Platform for MOU Lifecycle Management
  in Kenyan Institutions
- [Your Full Name] — [Registration Number]
- BSc Computer Science — Daystar University
- Supervisor: [Supervisor's Name]
- July 2026

---

## SLIDE 2: 1. Introduction

**Content:**

- What is an MOU? A formal instrument used by institutions to document
  partnerships and commitments
- In Kenya, MOUs are used by:
  - Universities (~75) — research, exchange, partnerships
  - Government ministries (~47) — inter-agency coordination
  - NGOs (~500+) — implementing partner agreements
  - Corporates — joint ventures, supplier relationships
- A mid-sized university manages 100–300 active MOUs at any time
- MOU-Guru: a web platform that unifies the full MOU lifecycle in one system

**Speaker Notes:** "A Memorandum of Understanding is the primary vehicle through
which Kenyan institutions formalise partnerships. Universities, government,
NGOs, and corporates all rely on them — yet there is no dedicated platform
purpose-built for managing them in the Kenyan context. MOU-Guru fills this gap."

---

## SLIDE 3: 2. Problem Statement

**Content:**

- **The current state:** Word documents + email + spreadsheets
- **Needs assessment across 5 Kenyan institutions:**
  - 100% use Word + email for drafting and negotiation
  - 80% rely on spreadsheets or personal calendars for deadlines
  - 60% missed at least one renewal or obligation in the past 2 years
  - 40% concerned about document tampering
  - 100% interested in a dedicated platform
- **Three recurring failures:**
  1. No visibility into cross-agreement risks (e.g., same IP pledged to
     competing partners)
  2. Obligations and renewal deadlines lapse silently
  3. No reliable way to prove a signed document hasn't been altered

**Speaker Notes:** "A preliminary needs assessment revealed a consistent pattern
across institutions. MOUs are managed through fragmented, manual means, leading
to three systemic failures: no risk visibility, silent obligation lapses, and no
tamper-evident proof after signing."

---

## SLIDE 4: 3. Literature Review

**Content:**

- **Legal Tech Evolution:**
  - Wave 1 (2010–2015): Document automation — reduced drafting time but no
    post-signature management
  - Wave 2 (2015–2020): E-signature (DocuSign, Adobe Sign) — digitised signing
    but treated documents as static
  - Wave 3 (2020–Present): AI + Blockchain — contract analysis with
    tamper-evident verification
- **The Gap:**
  - Existing solutions priced in USD, grounded in Western law
  - No Kenya-specific CLM platform combining AI, blockchain, and local
    compliance
- **Key Technologies:**
  - RAG (Retrieval-Augmented Generation) — grounds LLM output in verified
    statutes, reducing hallucination
  - Blockchain notarisation — cryptographic hash anchored to Polygon for
    tamper-evident proof
  - Multi-tenant SaaS — strict data isolation between organisations
- **Kenya's Legal Framework:** KICA, Data Protection Act 2019, Business Laws
  Amendment Act 2020 — all support electronic transactions

**Speaker Notes:** "Legal technology has evolved through three waves. The
current wave combines AI and blockchain, but existing solutions are designed for
Western markets. MOU-Guru is positioned within this third wave but
differentiated by its focus on Kenya, its grounding in verified local statutes,
and its integration of local payment and communication channels."

---

## SLIDE 5: 4. System Design and Analysis

**Content:**

**Architecture:**

```
┌─────────────────────────────────────────┐
│        PRESENTATION LAYER               │
│   Preact Islands + Deno Fresh + Tailwind│
└──────────────────┬──────────────────────┘
                   │ HTTP / SSE
┌──────────────────▼──────────────────────┐
│           APPLICATION LAYER             │
│  Fresh Routes + Auth + RBAC             │
└──────┬───────────────┬──────────────────┘
       │               │
┌──────▼──────┐  ┌─────▼──────┐  ┌────────▼────────┐
│  AI ENGINE  │  │ BLOCKCHAIN │  │   DATA LAYER    │
│  MOU-GAE    │  │ RELAYER    │  │  CockroachDB    │
│  + RAG      │  │ Ethers.js  │  │  31 tables      │
│  + Gemini   │  │ Polygon    │  │  + RLS          │
└─────────────┘  └────────────┘  └─────────────────┘
```

- **Presentation:** Preact islands, mobile-first
- **Application:** Deno Fresh, JWT auth, 6 RBAC roles (Admin, Manager, Editor,
  Signatory, Viewer, Guest)
- **AI Engine:** Gemini API + RAG against Kenyan statutes
- **Blockchain:** Polygon (Ethereum L2) for hash anchoring
- **Data:** CockroachDB, 31 tables, 50+ foreign keys

**Entity-Relationship Model:**

```
tenants ──┬── departments ──── app_users
          ├── mous ──┬── parties ── contacts
          │          ├── obligations ── reminders
          │          ├── milestones
          │          ├── signatories
          │          ├── amendments
          │          ├── audit_logs
          ├── templates
          └── wallet_transactions
```

**Key Design Decisions:**

- Query-level tenant isolation (not RLS alone)
- RAG grounding to reduce AI hallucination
- Polygon L2 for low-cost blockchain anchoring
- M-Pesa integration for local payments

**Speaker Notes:** "The system follows a layered architecture. The presentation
layer uses Preact islands rendered by Deno Fresh. The application layer enforces
JWT authentication and role-based access control. Two specialized services sit
alongside: the AI engine, which grounds analysis in verified Kenyan statutes
using RAG, and the blockchain relayer, which anchors document hashes to Polygon.
The data layer is CockroachDB with 31 tables and row-level security."

---

## SLIDE 6: 5. System Implementation

**Content:**

**Tech Stack:**

| Layer      | Technology                          |
| ---------- | ----------------------------------- |
| Frontend   | Preact + Tailwind CSS               |
| Framework  | Deno Fresh 1.7.3                    |
| Runtime    | Deno v2.x                           |
| Database   | CockroachDB (PostgreSQL-compatible) |
| AI         | Gemini API + RAG                    |
| Blockchain | Polygon (Ethers.js)                 |
| Payments   | M-Pesa (Daraja API)                 |
| SMS        | Africa's Talking                    |
| CI/CD      | GitHub Actions                      |
| Hosting    | Deno Deploy                         |

**Implementation Statistics:**

| Metric              | Value                  |
| ------------------- | ---------------------- |
| Source files        | ~250                   |
| Route handlers      | 132                    |
| Interactive islands | 60                     |
| Database tables     | 31                     |
| Test cases          | 54                     |
| Templates           | 42 across 7 categories |

**Key Modules Implemented:**

- Multi-tenant auth (JWT + OAuth + SMS OTP)
- Dynamic MOU wizard (fields change per agreement type)
- AI-assisted drafting with RAG grounding
- Playbook Audit (12+ analysis checks)
- Multi-party e-signature with dual-mode pad
- Blockchain hash anchoring to Polygon
- Autonomous obligation engine with multi-channel reminders
- Subscription billing + M-Pesa token wallet

**Testing:**

- 54 test cases across auth, MOU lifecycle, payments, security
- Security testing: cross-tenant access, JWT forgery, SQL injection
- AI output evaluation against held-out MOU samples
- Blockchain integrity verification (tampered payloads rejected)

**Speaker Notes:** "The system is built on Deno Fresh with Preact, CockroachDB,
and the Gemini API. It comprises approximately 250 source files, 132 route
handlers, and 60 interactive islands. Key modules include multi-tenant
authentication, AI-assisted drafting with RAG, blockchain anchoring, and an
autonomous obligation engine. All 54 test cases pass, and security testing
confirms no cross-tenant data leakage."

---

## SLIDE 7: 6. Recommendations

**Content:**

1. **Mobile App:** Native Android/iOS for offline access and push notifications
2. **Multi-Language:** Swahili and local language support
3. **Court Admissibility:** Research on blockchain evidence in Kenyan courts
4. **API Marketplace:** Third-party integrations (KRA, eCitizen, etc.)
5. **Advanced Analytics:** Predictive obligation risk scoring
6. **Wider Pilot:** Evaluation across 10+ institutions for broader validation

**Speaker Notes:** "Future work includes a native mobile app, multi-language
support, legal research into blockchain evidence admissibility, an API
marketplace, advanced predictive analytics, and a wider pilot evaluation."

---

## SLIDE 8: 7. Walkthrough — A Walk Through the System

**Content:** Live demo at **mou-guru.kagz-01.deno.net**

**Demo Flow:**

1. **Template Selection** — 42 templates across 7 categories (Agribusiness,
   Chamas, SMEs, Government, Education, Real Estate, Employment)
2. **Dynamic Wizard** — Step 1: Agreement Type → Step 2: Core Details → Step 3+:
   Dynamic Fields → Final: Review
3. **AI-Assisted Drafting** — Inline suggestions, Kenya-specific legal
   references, one-click insertion
4. **Playbook Audit** — Missing clauses, date logic, party balance, conflicting
   terms
5. **Party Invitation** — Email/SMS with secure tokens
6. **E-Signature** — Dual-mode pad (canvas + typed), real-time status
7. **Blockchain Verification** — Hash anchored to Polygon, public verification
   endpoint
8. **Obligation Dashboard** — Upcoming deadlines, multi-channel reminders

**Speaker Notes:** "I'll now walk through the complete MOU lifecycle, starting
from template selection, through AI-assisted drafting, to blockchain
verification and obligation tracking."

---

## SLIDE 9: Thank You

- Thank You
- Questions?
- [Your Name] — [Registration Number]
- Supervisor: [Supervisor's Name]
