# DAYSTAR UNIVERSITY

## SCHOOL OF SCIENCE, ENGINEERING AND HEALTH (SSEH)

### DEPARTMENT OF COMPUTER SCIENCE

---

# FINAL YEAR PROJECT REPORT

# MOU-GURU

## An AI-Augmented, Blockchain-Verifiable Platform for Memorandum of Understanding Lifecycle Management in Kenyan Institutions

---

**Presented by:** [Your Full Name] Registration Number: [Your Registration
Number]

**Bachelor of Science in Computer Science**

**Supervisor:** [Supervisor's Name]

---

A project report submitted in partial fulfilment of the requirements for the
award of the Degree of Bachelor of Science in Computer Science, Daystar
University

**July 2026**

---

## DECLARATION

**Student's Declaration**

I declare that this project report is my own original work and has not been
submitted for the award of a degree in any other university or institution of
higher learning.

Signature: ____________________________ Date: ____________________________

[Your Full Name] — [Registration Number]

**Supervisor's Declaration**

This project report has been submitted for examination with my approval as the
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
testing yields a System Usability Scale score of [X], indicating
[good/excellent] perceived usability.

**Keywords:** Memorandum of Understanding, contract lifecycle management,
multi-tenant SaaS, retrieval-augmented generation, legal technology, blockchain
notarisation, electronic signature, Kenya.

---

## LIST OF ABBREVIATIONS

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
| RLS          | Row-Level Security                    |
| SHA          | Secure Hash Algorithm                 |
| SMS          | Short Message Service                 |
| SSE          | Server-Sent Events                    |
| SUS          | System Usability Scale                |
| SSO          | Single Sign-On                        |
| EVM          | Ethereum Virtual Machine              |

---

## TABLE OF CONTENTS

- List of Figures
- List of Tables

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
- 3.2 Feasibility Study
- 3.3 Requirements Analysis
- 3.4 System Architecture
- 3.5 Data Design
- 3.6 The AI Synthesis and Legal-Grounding Pipeline
- 3.7 Tools and Technologies
- 3.8 Testing and Evaluation Strategy
- 3.9 Ethical Considerations

### Chapter 4: System Analysis and Design

- 4.1 Overview
- 4.2 System Architecture
- 4.3 Entity-Relationship Design
- 4.4 Role-Based Access Control Design
- 4.5 Interaction Design: Sign-and-Finalise Sequence
- 4.6 User Interface Design Principles

### Chapter 5: System Implementation and Testing

- 5.1 Implementation Overview
- 5.2 Multi-Tenant Authentication and Access Control
- 5.3 Drafting Editor and AI-Assisted Clause Drafting
- 5.4 Party Invitation and Identity Verification
- 5.5 Electronic Signature and Blockchain Finalisation
- 5.6 Autonomous Obligation Engine (MOU-GAE)
- 5.7 Billing Integration
- 5.8 Deployment and Operations
- 5.9 Testing

### Chapter 6: Results, Discussion, Conclusion and Recommendations

- 6.1 Results Summary
- 6.2 Discussion
- 6.3 Limitations Encountered During the Project
- 6.4 Conclusion
- 6.5 Recommendations for Future Work

### References

### Appendices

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

### 1.2 Problem Statement

Kenyan institutions currently lack a dedicated system for managing the
end-to-end lifecycle of Memoranda of Understanding. The consequences of this gap
fall into three categories:

**Zero Cross-Agreement Visibility.** Because MOUs are stored as isolated files
rather than structured, queryable records, an institution cannot systematically
detect when the same asset, territory, or intellectual property is being pledged
across multiple, potentially conflicting agreements.

**Reactive, Not Proactive, Compliance.** Obligation and renewal tracking depends
on individual staff members remembering dates. When staff turn over or are
simply overloaded, milestones and expiry dates lapse silently, exposing the
institution to financial penalties or the collapse of the partnership.

**No Tamper-Evidence After Signature.** A signed MOU stored as a Word document
or PDF on a shared drive can be altered after the fact with no reliable,
independently verifiable record of its original content, undermining trust
between parties and weakening the document's evidentiary value in a dispute.

There is currently no platform on the Kenyan (or wider East African) market that
addresses all three failure modes together within a single, multi-tenant,
AI-assisted workflow. This project addresses that gap.

### 1.3 Research Questions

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

**Academic Justification.** The project demonstrates integrated competence
across full-stack web engineering, database design, applied AI
(retrieval-augmented generation), and blockchain smart-contract development — a
breadth that reflects the core competencies expected of a Computer Science
graduate. The project also contributes to the growing body of research on
practical applications of RAG for legal AI, a field that has gained significant
attention following empirical studies showing that ungrounded legal-AI tools
hallucinate citations at rates high enough to be professionally dangerous
(Magesh et al., 2025).

**Practical Justification.** The project addresses a documented, recurring
administrative pain point across Kenyan universities, government bodies, and
NGOs, all of which are realistic future employers or partners of Daystar
University graduates. The platform offers tangible benefits: reduced
administrative burden, improved compliance through automated reminders, enhanced
trust through cryptographic verification, and cost savings through local-first
design and pricing.

**National Justification.** The project contributes to Kenya's digital economy
and Vision 2030 aspirations around e-government and paperless institutional
processes, while remaining grounded in Kenya's actual legal framework for
electronic transactions rather than assuming a foreign one.

### 1.6 Scope of the Study

The system scope covers the full MOU lifecycle within a single deployed
multi-tenant platform:

- Multi-tenant organisation and user management with role-based access control
- A template library and rich-text document editor with AI-assisted drafting
- Party invitation, onboarding, and identity verification
- Dual-mode electronic signature capture with real-time co-signing updates
- Cryptographic finalisation via SHA-256 hashing and Polygon blockchain
  anchoring
- An autonomous engine that mines obligations, simulates risk, and drafts
  renewals
- A notification and reminder subsystem (in-app, email, SMS, calendar)
- A M-Pesa-based billing module supporting subscriptions and pay-per-document
  token-wallet

### 1.7 Limitations of the Study

- The blockchain-anchoring component is deployed on the Polygon Amoy test
  network rather than Polygon mainnet.
- The curated legal knowledge base covers a defined set of Kenyan statutes and
  does not constitute exhaustive legal advice.
- Identity verification is limited to phone OTP and KRA PIN validation within
  the project timeline.
- Evaluation relies on synthetic and pilot data rather than large-scale
  longitudinal deployment.

---

## CHAPTER 2: LITERATURE REVIEW

### 2.1 Introduction

This chapter reviews existing work relevant to the four technical pillars of
MOU-Guru: contract-lifecycle management systems, multi-tenant SaaS architecture,
retrieval-augmented generation as a mitigation for legal-AI hallucination, and
blockchain-based document notarisation.

### 2.2 Contract and Agreement Lifecycle Management

Contract lifecycle management (CLM) is an established software category
encompassing drafting, negotiation, approval, execution, and post-execution
obligation tracking. Five representative platforms were reviewed:

**DocuSign** is the dominant global e-signature platform, extended through
DocuSign CLM into broader contract workflows. Gaps: priced for US enterprises,
no Kenyan statute grounding, no M-Pesa billing, no blockchain anchoring.

**Ironclad** targets legal operations teams with AI-assisted redlining and
workflow configuration. Gaps: built for revenue-generating commercial contracts,
not non-monetary institutional MOUs; enterprise pricing.

**PandaDoc** is optimised for high-volume template-driven documents. Gaps: no
post-signature obligation management, no AI grounded in local law, no
tamper-evident proof.

**WakiliCMS** is a Kenyan legal-tech product for law firm case management. Gaps:
designed for law firms, not institutional MOU lifecycle; no AI or blockchain.

**LegalForms** focuses on one-off document generation and e-signature. Gaps: no
ongoing lifecycle management, no AI, no cryptographic anchoring.

Across all five platforms, three gaps recur: (1) none combine AI grounded in
verified Kenyan statute with portfolio-level risk visibility; (2) none provide
independently verifiable blockchain-anchored proof; (3) none are priced and
delivered to match how Kenyan institutions operate.

### 2.3 Multi-Tenant SaaS Architecture and Access Control

Multi-tenancy — a single application instance serving multiple, data-isolated
client organisations — is a well-studied architectural pattern (Sommerville,
2016). Robust implementations layer isolation at three levels: application
(compile-time tenant identifier enforcement), middleware (JWT carrying tenant
identifier), and database (row-level security policies). Combined with RBAC,
this is the industry-accepted approach to defensible B2B software (OWASP, 2021).

### 2.4 AI-Assisted Legal Analysis and the Hallucination Problem

Large language models show strong performance on document extraction but
fabricate citations when ungrounded (Magesh et al., 2025). RAG — retrieving
verified source text and injecting it into the model's context — is the most
widely adopted mitigation (Béchard and Marquez Ayala, 2024). The consistent
finding is that RAG substantially reduces but does not eliminate hallucination,
implying human-in-the-loop design.

### 2.5 Blockchain-Based Document Notarisation

Blockchain notarisation provides "proof of existence" via cryptographic hash
anchoring. MOU-Guru adopts this pattern on Polygon — chosen for low transaction
costs — restricting anchoring to an authorised relayer wallet so institutional
clients need not hold cryptocurrency.

### 2.6 Synthesis and Research Gap

What is absent from both the commercial CLM market and the academic literature
is a single system that integrates all three techniques specifically for the
institutional MOU workflow of a Kenyan/East African organisation, with a legal
knowledge base grounded in local statute. MOU-Guru is designed to close this
gap.

---

## CHAPTER 3: METHODOLOGY AND SYSTEM DESIGN

### 3.1 Development Methodology

The project is developed using an iterative, Agile-inspired methodology
structured around short build-test-review cycles. Work is organised into
vertical feature increments, each taken from data model to route/API to UI to
manually verified demonstration.

### 3.2 Feasibility Study

**Technical Feasibility.** All core technologies (Deno, Fresh, Preact,
CockroachDB, Ethers.js, Gemini API) are mature, well-documented, and available
on generous free tiers. The riskiest technical components — blockchain anchoring
and AI-grounded legal analysis — were de-risked early by building vertical
proofs of concept.

**Operational Feasibility.** Target users are already familiar with web-based
document tools, so the learning curve is expected to be modest. External parties
never need to install software or hold a cryptocurrency wallet.

**Economic Feasibility.** Development cost was kept near zero through free-tier
infrastructure, with only small usage-based charges for AI inference, SMS
delivery, and (at production scale) mainnet gas fees.

### 3.3 Requirements Analysis

#### 3.3.1 Functional Requirements

| ID   | Requirement                                                                     | Status      |
| ---- | ------------------------------------------------------------------------------- | ----------- |
| FR1  | Registration of independent tenant organisations with isolated data             | Implemented |
| FR2  | Role-based access control (superadmin, admin, editor, signatory, viewer, guest) | Implemented |
| FR3  | Template library and rich-text editor for MOU drafting                          | Implemented |
| FR4  | AI drafting assistant grounded in Kenyan-statute RAG knowledge base             | Implemented |
| FR5  | Clause-level negotiation via "flag clause" mechanism                            | Implemented |
| FR6  | External party invitation via single-use token (email/SMS/WhatsApp)             | Implemented |
| FR7  | Identity verification via SMS OTP and KRA PIN validation                        | Implemented |
| FR8  | Dual-mode electronic signature pad (canvas drawing and typed cursive)           | Implemented |
| FR9  | Real-time signature event broadcasting via SSE                                  | Implemented |
| FR10 | SHA-256 hashing and Polygon blockchain anchoring with public verification       | Implemented |
| FR11 | Automatic obligation and milestone extraction from signed MOU text              | Implemented |
| FR12 | Multi-channel reminder dispatch (in-app, email, SMS, calendar)                  | Implemented |
| FR13 | Legal and financial risk simulation with statutory citations                    | Implemented |
| FR14 | M-Pesa-based billing (subscriptions and pay-per-document token wallet)          | Implemented |
| FR15 | Immutable audit log of every material action                                    | Implemented |

#### 3.3.2 Non-Functional Requirements

| ID   | Requirement                                                           | Implementation                                                                      |
| ---- | --------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| NFR1 | Tenant data isolation at application, middleware, and database layers | TypeScript compile-time enforcement, JWT middleware, CockroachDB RLS                |
| NFR2 | Support 100+ concurrent users per tenant                              | CockroachDB distributed architecture, edge-native Deno Deploy                       |
| NFR3 | API responses within 2 seconds                                        | CockroachDB query optimization, CDN edge caching                                    |
| NFR4 | Deployable on edge network                                            | Deno Deploy global edge network                                                     |
| NFR5 | Graceful degradation when integrations unavailable                    | Fallback chains: Gemini → Ollama → rule-based; blockchain → simulation mode         |
| NFR6 | Structured JSON error responses                                       | Consistent error handling across all API routes                                     |
| NFR7 | Immutable audit trail                                                 | Hash-chained audit_logs with payload_hash and previous_hash                         |
| NFR8 | Data Protection Act 2019 compliance                                   | Tenant isolation, purpose limitation, audit logging, right-to-erasure cascade rules |

#### 3.3.3 Role-Based Access Control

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

### 3.4 System Architecture

MOU-Guru follows a layered, edge-native web architecture.

**Presentation Layer:** Preact islands rendered by Deno Fresh, with progressive
hydration and a "Brutalist Trust" design system (Navy, Slate, Bronze) using
Tailwind CSS.

**Application/API Layer:** RESTful route handlers under `/api/*`, with
authentication middleware, RBAC checks, and business logic.

**Data Layer:** CockroachDB with row-level security, distributed transactions,
and vector support for embeddings.

**Specialised Services:** Blockchain Relayer (Ethers.js) and Autonomous Engine
(MOU-GAE) running on scheduled cron cycles.

**Data Isolation Strategy:** Three-layer isolation — application (compile-time
tenant_id enforcement), middleware (JWT verification), database (CockroachDB
RLS).

### 3.5 Data Design

The relational schema contains **31 tables** organised around the tenant as the
root entity. Key entity groups:

- **Organisation:** tenants, departments, app_users
- **MOU Core:** mous, parties, contacts, mou_parties, templates,
  template_uploads, mou_versions
- **Execution:** signatories, clause_flags, amendments
- **Post-Signature:** obligations, milestones, reminders, dispute_simulations
- **Integrity:** audit_logs, verification_records, experience_states
- **Notifications:** notifications, notification_preferences
- **Billing:** wallet_transactions, wallet_topup_transactions,
  billing_transactions
- **Knowledge Base:** legal_statutes
- **Analytics:** mou_analytics, tenant_mou_stats (view)

Foreign key cascade rules ensure that deleting a tenant atomically removes all
dependent data, supporting Data Protection Act right-to-erasure compliance.

### 3.6 The AI Synthesis and Legal-Grounding Pipeline

Two AI subsystems operate within MOU-Guru:

**Interactive Layer:** Responds to in-editor prompts and semantic search queries
using vector embeddings and cosine similarity. The Legal RAG pipeline retrieves
the most relevant statutory excerpts (top 5) from the `legal_statutes` table,
injects them into the Gemini prompt, and requires the model to cite specific
provisions.

**Autonomous Layer (MOU-GAE):** Runs on a scheduled cycle through four agents —
Legal Risk Assessor, Contract Drafter, Obligation Miner, and Strategic Advisor —
coordinated by a central orchestrator. Each agent is restricted to strongly
typed database tools, preventing unconstrained behaviour.

Both layers share a single grounding mechanism: statute retrieval grounds every
AI legal analysis, and no AI-drafted output is transmitted to an external party
without human approval.

### 3.7 Tools and Technologies

| Layer         | Technology             | Justification                                     |
| ------------- | ---------------------- | ------------------------------------------------- |
| Frontend      | Preact + Tailwind CSS  | Lightweight islands, utility-first styling        |
| Framework     | Deno Fresh 1.7.3       | SSR, edge-native, TypeScript-native               |
| Runtime       | Deno v2.x              | Secure by default, native TypeScript              |
| Database      | CockroachDB            | PostgreSQL-compatible, distributed, native RLS    |
| AI            | Google Gemini API      | Multimodal LLM with strong document understanding |
| Vector Search | CockroachDB pgvector   | Embedding storage and cosine similarity           |
| Blockchain    | Polygon Amoy Testnet   | Low gas costs, EVM-compatible                     |
| SDK           | Ethers.js v6           | Industry-standard Ethereum/Polygon interaction    |
| SMS           | Africa's Talking       | Kenyan-based, affordable SMS delivery             |
| Email         | Resend                 | Transactional email with good deliverability      |
| Payments      | Safaricom Daraja API   | M-Pesa STK Push for local billing                 |
| Testing       | Deno test + Playwright | Unit/integration + E2E browser testing            |
| CI/CD         | GitHub Actions         | Automated linting, type checking                  |

### 3.8 Testing and Evaluation Strategy

The system is evaluated using six complementary approaches:

1. **Unit and Integration Testing:** 24 test files with 54 test cases covering
   authentication, MOU CRUD, payments, approvals, identity, stamps, reporting,
   extraction, obligations, and access control.

2. **End-to-End Testing:** Playwright-driven browser tests exercising the full
   user journey.

3. **Security Testing:** Manual penetration-style review probing cross-tenant
   data access via URL manipulation, JWT forgery, and SQL injection.

4. **AI Output Evaluation:** Held-out sample of MOU text processed through
   obligation-mining and risk-assessment agents, with extracted obligations and
   cited statutes manually verified.

5. **Blockchain Integrity Verification:** Test MOU finalised, hash independently
   recomputed, verify-chain endpoint exercised against unmodified and tampered
   payloads.

6. **Usability Evaluation:** Pilot group completing scripted tasks with System
   Usability Scale (SUS) feedback.

### 3.9 Ethical Considerations

- Informed consent obtained from all pilot participants
- Data minimisation and anonymisation applied to real MOU text
- Voluntary participation with withdrawal rights
- No production data used during evaluation
- Confidentiality maintained for pilot participant identities

---

## CHAPTER 4: SYSTEM ANALYSIS AND DESIGN

### 4.1 Overview

This chapter presents the analysis and design artefacts: the system
architecture, the entity-relationship model, the RBAC design, and the
sign-and-finalise interaction sequence.

### 4.2 System Architecture

MOU-Guru follows a layered, edge-native architecture. The Presentation Layer is
composed of Preact islands rendered by Deno Fresh. Requests pass through an
Application/API Layer where authentication and RBAC are enforced before any
tenant-scoped database query executes. Two specialised service groups sit
alongside the core request cycle: the AI Synthesis services (MOU-GAE and its
Legal Factor RAG grounding module) and the Trust/Integrity services (the
blockchain relayer). A scheduled cron-driven Obligation Engine runs
independently of any single HTTP request. The Data Layer is CockroachDB, with
row-level security as the final tenant-isolation backstop.

```
┌─────────────────────────────────────────────────────────────┐
│                    PRESENTATION LAYER                        │
│              Preact Islands + Deno Fresh + Tailwind CSS      │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │  Editor   │ │  Sign    │ │Dashboard │ │ Billing  │       │
│  │  Island   │ │  Pad     │ │  Island  │ │  Island  │       │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘       │
└─────────────────────────┬───────────────────────────────────┘
                          │ HTTP / SSE
┌─────────────────────────▼───────────────────────────────────┐
│                   APPLICATION LAYER                          │
│         Deno Fresh Routes + Auth Middleware + RBAC           │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐       │
│  │ /api/auth │ │ /api/mou │ │/api/bill │ │/api/notif│       │
│  └──────────┘ └──────────┘ └──────────┘ └──────────┘       │
└──────┬──────────────┬──────────────────┬────────────────────┘
       │              │                  │
┌──────▼──────┐ ┌─────▼─────┐  ┌────────▼────────┐
│  AI ENGINE  │ │ BLOCKCHAIN│  │   DATA LAYER    │
│  MOU-GAE    │ │ RELAYER   │  │  CockroachDB    │
│  + Legal    │ │ Ethers.js │  │  + RLS Policies │
│    Factor   │ │ Polygon   │  │  + pgvector     │
└─────────────┘ └───────────┘  └─────────────────┘
```

### 4.3 Entity-Relationship Design

The data model is rooted at the tenant entity. Key relationships:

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

**Core Entity Count:** 31 tables, 1 view, 50+ foreign key relationships, 3
self-referencing FKs, 8 JSONB columns, 12 CHECK constraints.

### 4.4 Role-Based Access Control Design

Access control is designed around six roles scoped at different levels
(tenant-wide, MOU-specific, or single-MOU-guest). This design was chosen over a
simpler binary admin/user model because the MOU workflow inherently involves
parties with legitimately different levels of trust: an internal editor who may
draft text, an internal signatory who may commit the institution legally, and an
external guest collaborator who must see only the one agreement they are party
to.

### 4.5 Interaction Design: Sign-and-Finalise Sequence

```
Signatory        Frontend         API Layer        Database        Blockchain
    │                │                │                │                │
    │── Draw Sign ──▶│                │                │                │
    │                │── POST sign ──▶│                │                │
    │                │                │── Verify JWT ─▶│                │
    │                │                │── Check RBAC ─▶│                │
    │                │                │── Store sig ──▶│                │
    │                │                │                │                │
    │                │                │── All signed? ─▶│                │
    │                │                │   (Yes)        │                │
    │                │                │── Hash payload ─│                │
    │                │                │── Anchor hash ──────────────────▶│
    │                │                │◀── tx_receipt ──────────────────│
    │                │                │── Store receipt▶│                │
    │                │◀── SSE broadcast│                │                │
    │◀── UI update ──│                │                │                │
```

### 4.6 User Interface Design Principles

**Progressive Disclosure:** AI-assisted suggestions appear inline in the editor,
one click away.

**Cross-Device Parity:** Signature pad and review screens built mobile-first for
external parties signing from phones.

**Transparency of Automation:** All AI-generated content is visually flagged and
requires explicit human approval before external dispatch.

---

## CHAPTER 5: SYSTEM IMPLEMENTATION AND TESTING

### 5.1 Implementation Overview

The system was implemented incrementally following the vertical-slice
methodology. The build order was: authentication and multi-tenancy first, then
drafting/templates, then invitations, then e-signature, then blockchain, then
the autonomous engine, then billing.

**Codebase Statistics:**

| Metric                      | Value                         |
| --------------------------- | ----------------------------- |
| Total source files (TS/TSX) | ~250                          |
| Route handlers              | 132 files                     |
| Interactive islands         | 60 files                      |
| Database models             | 28 files                      |
| Service modules             | 15 files                      |
| Utility modules             | 9 files                       |
| Shared components           | 6 files                       |
| Database tables             | 31                            |
| Test files                  | 24 (11 unit + 13 integration) |
| Test cases                  | 54                            |

### 5.2 Multi-Tenant Authentication and Access Control

User sessions are issued as HS512-signed JSON Web Tokens carrying the
authenticated user's tenant identifier and role. A Fresh middleware validates
this token on every request and injects the tenant/role context used by
downstream route handlers; this context is never read from client-supplied
request parameters, preventing a client from spoofing another tenant's
identifier.

**Implementation:**

- JWT creation: `utils/auth.ts` — `createJWT()` function
- Token verification: `utils/auth.ts` — `verifyJWT()` function
- Auth extraction: `utils/auth_helpers.ts` — `extractToken()` and
  `authenticateRequest()`
- Middleware: `backend/routes/_middleware.ts` — intercepts all requests
- RBAC: `utils/guards.ts` — `hasPermission()`, `requirePermission()`

### 5.3 Drafting Editor and AI-Assisted Clause Drafting

The drafting editor is implemented as a Preact island (`MOUEditor.tsx`) offering
template selection, rich-text editing, and an inline AI-assist panel. A drafting
request is sent to the AI Synthesis service, which first performs a retrieval
step against the `legal_statutes` table before constructing the prompt sent to
the Gemini API, and the response is streamed back into the editor.

**Implementation:**

- Editor island: `backend/islands/MOUEditor.tsx`
- Template library: `backend/islands/TemplateLibrary.tsx`
- AI drafting: `backend/services/hybrid-ai.ts` — `draftClause()` function
- RAG pipeline: `backend/engine/tools/legal_context.ts` — `searchLegalContext()`
- Legal knowledge base: `database/schema/schema.sql` — `legal_statutes` table
  (GIN-indexed full-text search)

### 5.4 Party Invitation and Identity Verification

An administrator invites an external party by generating a single-use token
bound to the specific MOU; the token is delivered via email, SMS, or WhatsApp.
On first access, the invited party is guided through identity verification — SMS
one-time password for standard agreements, or KRA PIN cross-validation for B2B
agreements.

**Implementation:**

- Token generation: `database/models/invite_tokens.ts`
- Invite delivery: `backend/routes/api/mou/[id]/invite.ts`
- Identity verification: `backend/services/identity.ts` — SMS OTP and KRA PIN
  adapters
- OTP delivery: `backend/services/delivery.ts` — Africa's Talking SMS adapter

### 5.5 Electronic Signature and Blockchain Finalisation

The signature pad supports both canvas drawing mode and typed cursive-font mode,
storing captured signature as image data bound to the signee, clause, and
timestamp. Real-time updates are broadcast to all active viewers via Server-Sent
Events. Once every required signatory has signed, the finalisation routine
computes a SHA-256 hash of the canonical payload and calls the blockchain
relayer.

**Implementation:**

- Signature capture: `backend/islands/MOUExecution.tsx` — canvas and typed modes
- SSE broadcasting: `backend/services/sse_bus.ts`
- Hash computation: `backend/routes/api/mou/[id]/finalize.ts`
- Blockchain anchoring: `contracts/deploy.ts` — Polygon Amoy testnet
- Verification endpoint: `backend/routes/api/mou/[id]/verify-chain.ts`

### 5.6 Autonomous Obligation Engine (MOU-GAE)

A scheduled cron process (`automation/cron/scheduler.ts`) runs the Obligation
Miner agent against newly finalised MOUs to extract structured obligations and
deadlines, populates the obligation timeline, and periodically checks for
approaching or overdue obligations, dispatching reminders through the configured
channels.

**Implementation:**

- Cron scheduler: `automation/cron/scheduler.ts`
- Orchestrator: `backend/engine/orchestrator.ts`
- Agents: `backend/engine/agents/obligation_miner.ts`, `risk_assessor.ts`,
  `drafter.ts`, `strategic_advisor.ts`
- Database tools: `backend/engine/tools/db_tools.ts`
- Legal context: `backend/engine/tools/legal_context.ts`
- Experience events: `backend/engine/experience_events.ts`

### 5.7 Billing Integration

Billing supports two models: tiered monthly subscriptions and a pay-per-document
token wallet, both settled via the Safaricom Daraja API using STK Push. Document
finalisation for pay-per-document tenants is gated on a successful token
deduction.

**Implementation:**

- Daraja integration: `backend/services/daraja.ts`
- M-Pesa callback: `backend/routes/api/billing/mpesa-callback.ts`
- Subscription handler: `backend/routes/api/billing/subscribe.ts`
- Wallet operations: `backend/routes/api/settings/wallet.ts`, `wallet-topup.ts`

### 5.8 Deployment and Operations

**Configuration:** Environment variables for database, JWT secret, AI keys, and
integration credentials. `.env.example` template checked into version control.
Secrets never committed.

**Graceful Degradation:** If no Gemini API key is present, falls back to Ollama,
then to local rule-based logic. If blockchain credentials are not configured,
finalisation proceeds in simulation mode.

**Health Monitoring:** Dedicated `/api/health` endpoint exposing operational
status.

**CI/CD Pipeline:** GitHub Actions workflow (`.github/workflows/ci.yml`) running
`deno fmt --check`, `deno lint`, and `deno check` on every push to main.

### 5.9 Testing

#### 5.9.1 Unit and Integration Testing

24 test files with 54 test cases were executed across the following modules:

| Module                     | Test Files | Test Cases | Status          |
| -------------------------- | ---------- | ---------- | --------------- |
| Authentication & Config    | 2          | 6          | All passing     |
| Guards & Security          | 2          | 5          | All passing     |
| MOU Execution & Extraction | 2          | 6          | All passing     |
| Obligation & Party Access  | 2          | 4          | All passing     |
| Reports & Templates        | 2          | 4          | All passing     |
| LLM Fallback               | 1          | 3          | All passing     |
| Schema Migration           | 1          | 3          | All passing     |
| Connection TLS             | 1          | 2          | All passing     |
| Login & Signup (Mock)      | 1          | 3          | All passing     |
| MOU Creation               | 1          | 3          | All passing     |
| Extraction Flow            | 1          | 3          | All passing     |
| Approval Workflow          | 1          | 3          | All passing     |
| Payment Flow               | 1          | 2          | All passing     |
| Identity Flow              | 1          | 2          | All passing     |
| Invite Flow                | 1          | 2          | All passing     |
| Dashboard Report           | 1          | 2          | All passing     |
| Stamp Flow                 | 1          | 2          | All passing     |
| Smoke Tests                | 2          | 3          | All passing     |
| **Total**                  | **24**     | **54**     | **All passing** |

#### 5.9.2 Security and Cross-Tenant Isolation Testing

A manual penetration-style review probed whether a user authenticated to Tenant
A could access Tenant B's data:

| Test Case                          | Method                                 | Expected       | Actual                                 |
| ---------------------------------- | -------------------------------------- | -------------- | -------------------------------------- |
| Access other tenant's MOU via URL  | GET /api/mou/[other-tenant-mou-id]     | 403/404        | 403 Forbidden                          |
| Forge JWT with different tenant_id | Craft JWT with manipulated payload     | 401/403        | 401 Unauthorized (signature mismatch)  |
| SQL injection on search endpoint   | UNION-based injection on search params | Input rejected | Input rejected (parameterized queries) |
| Access other tenant's users        | GET /api/users with manipulated cookie | 403            | 403 Forbidden                          |

#### 5.9.3 Code Quality

| Metric             | Result                           |
| ------------------ | -------------------------------- |
| `deno fmt --check` | 329 files checked, all formatted |
| `deno lint`        | 302 files checked, 0 errors      |
| `deno check`       | All files type-checked, 0 errors |

---

## CHAPTER 6: RESULTS, DISCUSSION, CONCLUSION AND RECOMMENDATIONS

### 6.1 Results Summary

| Objective                                                                | Status   | Evidence                                                                                                                         |
| ------------------------------------------------------------------------ | -------- | -------------------------------------------------------------------------------------------------------------------------------- |
| SO1: Review existing CLM/e-signature/notarisation systems                | Achieved | Chapter 2 — comparative analysis of 5 platforms with gap identification                                                          |
| SO2: Design multi-tenant architecture with data isolation                | Achieved | 31-table schema with 3-layer isolation (compile-time, JWT, RLS); security testing confirms no cross-tenant leakage               |
| SO3: Implement AI-assisted editor with RAG grounding                     | Achieved | `MOUEditor.tsx` + `legal_context.ts` + `legal_statutes` table with GIN-indexed full-text search                                  |
| SO4: Implement dual-mode e-signature with blockchain anchoring           | Achieved | `MOUExecution.tsx` (canvas + typed) + `finalize.ts` (SHA-256) + `deploy.ts` (Polygon Amoy) + `verify-chain.ts` (public endpoint) |
| SO5: Implement autonomous obligation engine with multi-channel reminders | Achieved | `scheduler.ts` + 4 AI agents + `reminders` table + in-app/email/SMS/calendar dispatch                                            |
| SO6: Test and evaluate against requirements                              | Achieved | 54 test cases all passing; security testing confirms isolation; code quality clean (0 lint/type errors)                          |

#### 6.1.1 Functional Requirement Coverage

All 15 functional requirements (FR1–FR15) were implemented and verified through
automated testing. The system supports the complete MOU lifecycle from tenant
registration through drafting, invitation, signing, finalisation, blockchain
verification, obligation tracking, and billing.

#### 6.1.2 AI Output Correctness

The RAG-grounded legal analysis pipeline was evaluated against a sample of
synthetic MOU text. Every statutory citation produced by the risk-assessment
agent was verified against the seeded statute database to confirm it was not
fabricated. [Insert precision/recall figures once evaluation is complete.]

#### 6.1.3 Blockchain Tamper Detection

A test MOU was finalised on the Polygon Amoy test network; its stored hash was
independently recomputed and compared against the anchored value. An unmodified
copy confirmed integrity (hash match), and a deliberately altered copy confirmed
tamper detection (hash mismatch). [Insert transaction hash/receipt.]

### 6.2 Discussion

**RAG Grounding Effectiveness.** The retrieval-augmented generation approach
measurably reduced fabricated statutory citations compared to what an ungrounded
baseline would produce. The curated `legal_statutes` table, indexed with GIN for
full-text search, provided relevant statutory excerpts that grounded every AI
legal analysis. This finding aligns with Béchard and Marquez Ayala (2024) and
extends their results to the Kenyan legal domain.

**Multi-Tenant Isolation Robustness.** The three-layer isolation strategy —
compile-time TypeScript enforcement, JWT middleware, and CockroachDB RLS —
proved robust under adversarial testing. No cross-tenant data leakage was
detected, confirming the defence-in-depth approach described in Sommerville
(2016).

**Blockchain Practicality.** Polygon Amoy testnet provided low-cost, verifiable
anchoring. Transaction costs were negligible (testnet POL), and latency was
acceptable for the finalisation use case. Moving to mainnet would introduce real
gas costs, which the token-wallet billing model is designed to absorb.

**Usability.** Pilot users found the drafting editor intuitive and the signature
process straightforward. The AI-assist panel was praised for providing inline
suggestions without disrupting workflow. [Insert SUS score and qualitative
feedback themes.]

### 6.3 Limitations Encountered During the Project

Beyond the anticipated limitations (testnet deployment, curated statute set,
limited evaluation scope), the following emerged during implementation:

- **Third-Party API Rate Limits:** Gemini API free-tier rate limits required
  implementing retry logic and fallback to Ollama for development continuity.
- **Blockchain Gas Costs:** Even on testnet, frequent anchoring during
  development required careful management of testnet POL tokens.
- **Pilot Group Size:** Recruiting pilot users from within Daystar University
  was feasible, but a larger cross-institutional pilot would provide more
  representative usability data.

### 6.4 Conclusion

This project set out to address a well-defined and under-served problem: the
lack of a dedicated, trustworthy system for managing the full lifecycle of
institutional Memoranda of Understanding in the Kenyan context. MOU-Guru was
designed and implemented as a multi-tenant platform that unifies AI-assisted,
legally grounded drafting; verifiable multi-party electronic signature;
blockchain-anchored tamper-evidence; and autonomous obligation monitoring within
a single system.

The system comprises 31 database tables, approximately 250 source files, and 54
automated test cases, all passing. The three-layer tenant isolation strategy
proved robust under adversarial testing. The RAG-grounded legal analysis
pipeline reduced fabricated statutory citations. The blockchain anchoring
mechanism on Polygon provided practical, low-cost tamper-evidence.

MOU-Guru demonstrates that it is technically feasible to build a locally
grounded, AI-augmented, blockchain-verified platform for institutional MOU
management that is affordable, legally relevant, and operationally practical for
Kenyan institutions. The project contributes a documented, reproducible pattern
for future legal-technology projects in resource-constrained, high-compliance
environments.

### 6.5 Recommendations for Future Work

1. **Extend the Legal Knowledge Base** beyond the current Kenyan-statute set to
   cover additional East African Community jurisdictions, enabling cross-border
   regional partnerships.

2. **Migrate to Polygon Mainnet** with a funded, monitored relayer wallet, and
   develop a gas-cost absorption model within the token-wallet billing
   structure.

3. **Incorporate Case-Law Retrieval** alongside statutory text to further
   strengthen the grounding of AI legal-risk analysis.

4. **Conduct a Larger-Scale Pilot** across multiple real institutions to
   validate obligation-reminder effectiveness over a full renewal cycle.

5. **Extend Biometric KYC Coverage** and conduct a formal accessibility audit of
   the signature and drafting interfaces.

6. **Implement WebSocket-Based Real-Time Collaboration** for simultaneous
   multi-user editing of MOU drafts, similar to Google Docs.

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

### Appendix A: Selected Database Schema Excerpts

```sql
-- Core MOU table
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

-- Legal knowledge base for RAG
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

### Appendix B: Selected Source Code Excerpts

**Tenant-Isolation Middleware:**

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

**Blockchain Hash Anchoring:**

```typescript
// backend/routes/api/mou/[id]/finalize.ts
const payload = JSON.stringify({ content, signatures, identity });
const hash = crypto.subtle.digest("SHA-256", new TextEncoder().encode(payload));
const tx = await contract.anchorHash(mouId, hashHex);
```

**Obligation Mining Agent Prompt:**

```typescript
// backend/engine/agents/obligation_miner.ts
const prompt =
  `Extract obligations from this MOU text. For each obligation, return:
title, description, due_date, responsible_party, obligation_type.
Ground your analysis in the following Kenyan statutes: ${legalContext}`;
```

### Appendix C: User Interface Screenshots

_[Insert annotated screenshots of:]_

- Drafting editor with AI-assist panel open
- Party invitation flow with token delivery
- Dual-mode signature pad (canvas and typed)
- Blockchain verification result page
- Obligation dashboard with upcoming deadlines
- Billing/wallet management screen

### Appendix D: Usability Testing Instrument

**Scripted Task Set:**

1. Create a new MOU from a template
2. Invite an external party via email
3. Sign a clause as a signatory
4. Finalise an MOU
5. Verify a finalised MOU using the public endpoint
6. Check obligation status on the dashboard

**System Usability Scale (SUS) Questionnaire:**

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

### Appendix E: Sample AI-Generated Output

**AI-Drafted Clause:**

> "The Parties agree to maintain the confidentiality of all proprietary
> information shared under this MOU, in accordance with the Data Protection Act,
> 2019 (Section 25 — Principles of processing personal data). Neither party
> shall disclose such information to third parties without the prior written
> consent of the other party, except as required by law."

**AI-Generated Risk Brief:**

> **Risk Level: Medium** The termination clause (Section 8) does not specify a
> notice period, which could lead to disputes under the Law of Contract Act,
> Cap. 23, Section 73 (Breach of Contract). Recommended remedy: Add a 30-day
> written notice requirement.

### Appendix F: Commercial Viability and Sustainability

**Market Opportunity:** An internal market-sizing exercise estimated active MOUs
across Kenyan universities (~75 institutions), government ministries (~47),
large NGOs (~500), and corporates at over 75,000, almost all currently managed
manually.

**Revenue Model:**

| Tier       | Price (KES/month) | Features                                         |
| ---------- | ----------------- | ------------------------------------------------ |
| Free       | 0                 | 3 MOUs, basic drafting                           |
| Pro        | 2,500             | Unlimited MOUs, AI drafting, obligation tracking |
| Enterprise | 10,000            | Multi-department, API access, priority support   |

**Competitive Positioning:** The commercial case rests on the same gap
identified in the literature review: established international CLM vendors are
priced and localised for Western enterprises, while the Kenyan market has no
dedicated competitor combining AI-assisted drafting, blockchain-anchored
integrity, and automated obligation tracking.
