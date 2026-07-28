# MOU-Guru Autonomous Engine (MOU-GAE)

> The intelligence layer that transitions MOU-Guru from a passive data
> repository into a proactive, autonomous legal operative team.

---

## Table of Contents

1. [The Post-SaaS Paradigm](#1-the-post-saas-paradigm)
2. [Engine Architecture](#2-engine-architecture)
3. [The Orchestrator](#3-the-orchestrator)
4. [Agent 1: The Legal Risk Assessor](#4-agent-1-the-legal-risk-assessor)
5. [Agent 2: The Contract Drafter](#5-agent-2-the-contract-drafter)
6. [Constrained Tooling & Safety](#6-constrained-tooling--safety)
7. [The "Human-in-the-Loop" Ethos](#7-the-human-in-the-loop-ethos)

---

## 1. The Post-SaaS Paradigm

Traditional B2B SaaS applications (2010–2024) function essentially as "data
tables." Humans input data, humans read dashboards, and humans take action.

The **MOU-GAE** represents the 2025+ "Post-SaaS" era. Instead of waiting for a
human to log in and notice an expiring contract, the Engine autonomously:

- **Understands Context:** Reads the terms of expiring MOUs.
- **Predicts Outcomes:** Simulates the financial and legal fallout of missed
  deadlines.
- **Takes Action:** Drafts renewal addendums and issues formal notices.

The platform shifts from being a _tool you use_ to a _team member you manage_.

---

## 2. Engine Architecture

The engine is completely isolated from the standard web server logic. It lives
in `backend/engine/` and uses an object-oriented modular design for its
autonomous operatives:

```text
backend/engine/
├── orchestrator.ts             # The central heartbeat (Cron)
├── llm.ts                      # Deterministic LLM communication (Gemini 1.5 Pro)
├── experience.ts              # Runtime experience profile generator
├── agents/                     # Specialized autonomous operatives
│   ├── base.ts                 # Base Agent Interface
│   ├── drafter.ts              # Contract Drafter
│   ├── obligation_miner.ts     # Obligation Auto-Extractor
│   ├── risk_assessor.ts        # Dispute Simulator
│   └── strategic_advisor.ts    # Portfolio Analyst
└── tools/                  
    └── db_tools.ts             # Safe, constrained database access
```

### 2.1. Runtime Experience Orchestration

The AI engine is not just a data processor — it is also the runtime experience
orchestrator for MOU-Guru. The new experience layer creates a live session-level
profile for each MOU, user context, and workflow state.

The experience profile includes:

- `mood`: calm, urgent, confident, advisory, alert
- `palette`: primary, accent, background, surface, text, muted, border
- `tone`: operational, collaborative, risk-aware
- `workflowFocus`: the current action priority and suggested next step
- `message`: short banner copy for the page header
- `nextSteps`: concise operational guidance
- `workflowTiles`: adaptive workflow cards with title, subtitle, urgency,
  target, and action label
- `signalFlags`: overdue, expiring, finalized, blocked

This profile is generated on demand from the page handler, using a context
bundle that includes the MOU state, obligations, party coverage, risk
simulations, and the current user role.

It is then injected into layout and page rendering so the UI can:

- set CSS theme variables dynamically
- update header tone and card accent colors
- personalize workflow action language
- promote the most critical path through adaptive tile content

---

## 3. The Orchestrator

The Orchestrator (`orchestrator.ts`) is the brain of the engine. It wakes up on
a scheduled cron cycle (e.g., daily at midnight) and dynamically instantiates
all registered agents that implement the `Agent` interface.

It ensures that:

1. Operations run silently in the background without blocking the main UI
   thread.
2. Agents execute sequentially or in parallel, catching errors gracefully
   without crashing the entire system.

---

## 4. Agent Roster

### 4.1. The Legal Risk Assessor

**Trigger:** Discovers any Obligation marked as `Missed` or `Overdue` that has
not yet been simulated. **Operation:**

1. Extracts the obligation details and the parent MOU context.
2. Runs a **Dispute Simulation** against the LLM (Gemini 1.5 Pro), grounded in
   East African commercial law.
3. Assigns a `legal_risk_level` (low, medium, high, critical) and calculates the
   `estimated_impact_financial` penalty.
4. Suggests immediate `recommended_remedies` (e.g., "Issue formal cure notice").
5. Saves the simulation and alerts the Organization Admin.

### 4.2. The Contract Drafter

**Trigger:** Discovers any active MOU expiring in less than 30 days.
**Operation:**

1. Checks if a renewal has already been drafted.
2. Extracts the title, reference number, current end date, and renewal clauses.
3. Autonomously drafts a **1-Year Renewal Addendum** using the LLM.
4. Formats the changes into a structured JSON payload.
5. Saves the draft as `Proposed` and alerts Legal Editors.
6. Once the human editor approves, the new clauses are injected directly into
   the E-Signature pipeline, where they are signed and **cryptographically
   sealed** onto the blockchain.

### 4.3. The Obligation Miner

**Trigger:** Detects newly "Active" MOUs that have no timeline obligations
tracked in the database. **Operation:**

1. Extracts the MOU's strategic description, IP terms, renewal terms, and
   termination clauses.
2. Prompts the LLM to identify all actionable milestones and implied deadlines.
3. Calculates explicit due dates relative to the start/end dates.
4. Auto-populates the database's `obligations` timeline, instantly turning a
   static PDF into a trackable operational project.

### 4.4. The Strategic Advisor

**Trigger:** Runs a macro-level portfolio scan across all tenants.
**Operation:**

1. Aggregates data on active, expired, and expiring MOUs.
2. Analyzes the concentration of risk and operational bottlenecks.
3. Generates a **Strategic Intelligence Brief** featuring a health score and key
   risk insights.
4. Dispatches the brief as an executive-level in-app notification to tenant
   superadmins.

---

## 6. Constrained Tooling & Safety

Autonomous agents are powerful but prone to hallucination. To prevent the AI
from accidentally dropping a database table or hallucinating SQL queries, the
agents are **sandboxed**.

They do not have raw database access. Instead, they must interact through
`tools/db_tools.ts`. This file exposes strict, strongly-typed functions:

- `getExpiringMOUs(days)`
- `logDisputeSimulation(...)`
- `saveDraftAmendment(...)`

This guarantees structural integrity across the multi-tenant architecture.

---

## 7. The "Human-in-the-Loop" Ethos

**Ethical Design Principle:** _The AI prepares the work; the human makes the
decision._

The MOU-GAE will never unilaterally send a binding legal document to an external
party, nor will it unilaterally terminate a contract.

Its purpose is to remove the cognitive load of tracking and drafting. By the
time an Organization Admin logs in, the risk has been calculated and the
response has been drafted. The human simply reviews the context and clicks
**"Approve"**.

This ensures that legal professionals retain strategic control and domain
expertise while operating at 10x efficiency.

---

_MOU-Guru Engineering Documentation | 2026_
