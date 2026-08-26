# The Legal Factor: MOU-Guru's Statutory Intelligence System

> How MOU-Guru grounds its AI reasoning in verified, jurisdiction-specific law —
> not LLM hallucination.

---

## Table of Contents

1. [The Problem: AI Hallucination of Law](#1-the-problem-ai-hallucination-of-law)
2. [The Solution: Legal Factor (RAG)](#2-the-solution-legal-factor-rag)
3. [Architecture](#3-architecture)
4. [The Legal Knowledge Base](#4-the-legal-knowledge-base)
5. [How the Engine Uses It](#5-how-the-engine-uses-it)
6. [Citing a Specific Act or Clause](#6-citing-a-specific-act-or-clause)
7. [Jurisdiction Support Roadmap](#7-jurisdiction-support-roadmap)
8. [Adding New Laws](#8-adding-new-laws)

---

## 1. The Problem: AI Hallucination of Law

A generic LLM like Gemini or GPT, when asked to "analyze this contract under
Kenyan law," will produce responses that sound authoritative but may:

- Cite articles from the wrong constitution.
- Conflate statutory law with common law doctrines from other jurisdictions.
- Invent section numbers that do not exist.
- Summarize provisions incorrectly due to training data cutoffs.

For a legal platform managing enterprise agreements, **this is unacceptable**.
The Legal Factor was built to solve this.

---

## 2. The Solution: Legal Factor (RAG)

MOU-Guru uses a lightweight **Retrieval-Augmented Generation (RAG)** pipeline.
Before any AI analysis is triggered, the engine:

1. **Queries** a verified, curated database of legal statutes.
2. **Retrieves** the most relevant clauses for the specific MOU being analyzed.
3. **Injects** those clauses directly into the LLM's context window.
4. **Forces** the model to cite those exact provisions in its output.

The AI is not "thinking up" the law. It is reading from a verified source we
control.

---

## 3. Architecture

```text
backend/
├── engine/
│   └── tools/
│       └── legal_context.ts   # RAG query function (searches legal_statutes DB table)
├── scripts/
│   └── seed_kenya_laws.ts     # Populates the DB with Kenyan statutes
database/
└── schema/
    └── schema.sql             # The legal knowledge base schema (legal_statutes table, lines 646–691)
```

**Data Flow:**

```
MOU Draft / Missed Obligation
         ↓
  [legal_context.ts]
  query: "find statutes relevant to: {mou.description} {mou.ip_terms} {mou.governing_law}"
         ↓
  [PostgreSQL Full-Text Search on legal_statutes table]
         ↓
  Top 5 most relevant statutory excerpts retrieved
         ↓
  Injected into gemini-1.5-pro prompt
         ↓
  AI analysis returned WITH cited_law field
```

---

## 4. The Legal Knowledge Base

The `legal_statutes` table holds curated, verified excerpts from each governing
Act.

**Schema:**

| Column          | Type     | Description                                           |
| --------------- | -------- | ----------------------------------------------------- |
| `statute_id`    | UUID     | Primary key                                           |
| `jurisdiction`  | TEXT     | e.g. `"Kenya"`, `"Uganda"`, `"General"`               |
| `act_title`     | TEXT     | e.g. `"Constitution of Kenya, 2010"`                  |
| `section_title` | TEXT     | e.g. `"Article 31 — Right to Privacy"`                |
| `content`       | TEXT     | The full text of the section/clause                   |
| `keywords`      | TEXT[]   | Tags for improved search (e.g. `["privacy", "data"]`) |
| `search_vector` | TSVECTOR | Auto-generated column for Postgres Full-Text Search   |

A Postgres trigger (`tsvector_update` on `legal_statutes`, defined in
`schema.sql:668–678`) automatically maintains the `search_vector` column
whenever a row is inserted or updated, enabling efficient full-text search
without application-side indexing.

### Initial Kenya Seed (Acts Included)

> Note: There is currently no reliable open Kenyan legal API service for
> statutes or contract law. MOU-Guru therefore relies on an internally curated
> legal knowledge base seeded from verified Kenyan legislation, not on
> third-party open legal APIs.

| # | Act                                                 | Sections Seeded                                                     |
| - | --------------------------------------------------- | ------------------------------------------------------------------- |
| 1 | **Constitution of Kenya, 2010**                     | Bill of Rights (Articles 19–57), Chapter 6 (Leadership & Integrity) |
| 2 | **Law of Contract Act (Cap. 23)**                   | Formation, Consideration, Breach, Void Contracts                    |
| 3 | **Data Protection Act, 2019**                       | Sections 25–41 (Principles, Security, Rights of Data Subjects)      |
| 4 | **Employment Act, 2007 (Cap. 226)**                 | Sections 9, 10, 12 (Contracts of Service, Terms)                    |
| 5 | **Intellectual Property Act**                       | Copyright, Trademarks, Trade Secrets                                |
| 6 | **Public Procurement and Asset Disposal Act, 2015** | Tender Rules, Government Contracting                                |

---

## 5. How the Engine Uses It

### In the Risk Assessor Agent (Autonomous)

When the `RiskAssessorAgent` detects a missed or overdue obligation, it calls:

```typescript
const legalContext = await getLegalContextForJurisdiction(
  obs.governing_law, // e.g. "Kenya"
  obs.title + " " + obs.description, // semantic query
);
```

The query searches the DB for the most relevant clauses and returns structured
text that is injected into the Gemini prompt. The LLM must then respond with a
`cited_law` field naming the exact provision it relied upon.

### In the Wizard Auditor (Live)

When a user is drafting an MOU in the wizard, every time they trigger analysis,
the same function is called against their current draft text, returning
real-time compliance feedback grounded in actual statutes.

---

## 6. Citing a Specific Act or Clause

Any agent or API endpoint can cite a law directly using the search API:

```typescript
// Get statutes by exact act name
const statutes = await searchLegalStatutes({
  jurisdiction: "Kenya",
  act_title: "Data Protection Act",
});

// Get statutes by semantic keyword search
const statutes = await searchLegalStatutes({
  jurisdiction: "Kenya",
  query: "confidentiality breach penalty",
});
```

Both functions query the `legal_statutes` table and return structured results
that can be displayed in the UI or injected into a prompt.

---

## 7. Jurisdiction Support Roadmap

| Jurisdiction                | Status    | Notes                                                |
| --------------------------- | --------- | ---------------------------------------------------- |
| **Kenya**                   | ✅ Seeded | Full Bill of Rights, Contract, Data, Employment Acts |
| **Uganda**                  | 🗓 Planned | Constitution 1995, Data Protection Bill              |
| **Tanzania**                | 🗓 Planned | Constitution 1977, Law of Contract Act               |
| **Rwanda**                  | 🗓 Planned | Constitution 2003 (Revised 2015)                     |
| **UK (England & Wales)**    | 🗓 Planned | Contracts Act 1999, GDPR (UK)                        |
| **General / International** | ✅ Seeded | UNIDROIT Principles, Vienna Convention               |

---

## 8. Adding New Laws

To add a new jurisdiction or Act to the knowledge base:

1. Create a new entry in `backend/scripts/seed_{country}_laws.ts`.
2. Structure entries as
   `{ jurisdiction, act_title, section_title, content, keywords }`.
3. Run the seed script against the environment:
   ```bash
   deno run -A backend/scripts/seed_kenya_laws.ts
   ```
4. The `search_vector` column is updated automatically by a Postgres trigger
   (`tsvector_update`, defined in `database/schema/schema.sql:668–678`).

---

_MOU-Guru Engineering Documentation — Legal Factor | 2026_
