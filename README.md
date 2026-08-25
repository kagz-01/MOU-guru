# MOU-Guru: Cross-Protocol AI Synthesis Engine

**Final Year Computer Science Project** A hybrid Web3 + AI platform designed to
transform how institutions draft, negotiate, execute, and monitor Memoranda of
Understanding (MOUs) in Kenya.

## 🚀 The Problem & Market Gap

Currently, Kenyan institutions (universities, government bodies, private sector)
manage MOUs using fragmented, manual processes (Word documents, emails, filing
cabinets). This leads to:

1. **Zero Visibility:** Institutions cannot see cross-protocol risks (e.g.,
   exposing the same IP to multiple competing entities).
2. **Compliance Failures:** Milestone and obligation tracking is manual, leading
   to lapsed agreements.
3. **Lack of Trust:** Once signed, paper documents can be tampered with.

## 💡 The Solution

MOU-Guru bridges traditional legal workflows with **Web3 verification
technologies** and **Generative AI**.

- **AI Synthesis Engine (Gemini 1.5 Flash):** Analyzes the entire network of
  active MOUs to identify thematic legal risks, strategic trends, and
  institutional health insights.
- **Template Library & Rich-Text Editor:** Draft, edit, and manage MOUs directly
  in-browser with real-time M-Guru AI assistance, progressive clause consensus,
  and built-in version history.
- **Template Upload & Parsing:** Accepts PDF and DOCX uploads, extracts text and
  clause structure for ingestion into the editor.
- **Semantic RAG Search:** Allows users to query the MOU database using natural
  language (e.g., "show data sharing agreements with government bodies") via
  Gemini Embeddings and cosine similarity.
- **Dispute Simulation / What-If Scenarios:** Model hypothetical dispute
  outcomes across the MOU network before committing to legal positions.
- **Partner Credibility Scoring:** Algorithmic scoring of partner reliability
  based on historical MOU completion rates and obligation fulfillment.
- **Experience / State Engine:** Tracks institutional relationship state and
  surfaces context-aware recommendations across MOU lifecycles.
- **Hybrid Blockchain Anchoring (Polygon Amoy):** Hashes finalized MOUs and
  anchors them to a smart contract to guarantee tamper-proof cryptographic
  verification without exposing PII.
- **Dynamic E-Signature Engine:** Dual-mode Canvas (Draw) and Font (Type)
  signature capture stored securely as Base64 metadata mapped to clause hashes.
- **PDF Report Generation with E-Stamps:** Generates downloadable PDF reports
  with embedded e-stamp metadata for official documentation.
- **OAuth Social Login:** Google, Apple, and Microsoft sign-in for frictionless
  onboarding.
- **Autonomous Notification Engine & Reminders:** Unified dispatcher (Resend
  email, Africa's Talking SMS, in-app DB) with per-user channel toggles, quiet
  hours, and timezone-aware scheduling. Real-time push via SSE. Cron-driven
  obligation reminders with retry logic and delivery tracking.
- **Daraja M-PESA Pay-Per-Document Billing:** Integrated STK Push for Kenyan
  mobile payments with pay-per-document and premium feature gating.
- **Wallet Top-Up via M-Pesa:** In-wallet credit top-up through Daraja STK Push
  for seamless balance management.
- **Real-Time Analytics Dashboard:** SVG donut charts, compliance scoring,
  obligation heatmap, party activity tracking, trend indicators, and live
  activity feed with auto-refresh via polling.
- **Real-Time Collaboration Chat:** SSE-powered messaging with threads, emoji
  reactions, @mentions, typing indicators, read receipts, and per-clause
  discussions. Multi-language translation via LibreTranslate (open-source). See
  [COMMUNICATION.md](./COMMUNICATION.md) for full architecture.
- **Chat Engagement Metrics:** Dashboard with message counts, response times,
  unresolved questions, engagement scores, and per-clause activity bars.

## 🏛️ Architecture Index

To enforce a "One Document = One Architectural Domain" structure, deep-dive
documentation is split into the following references:

1. **[USER-FLOW.md](./USER-FLOW.md)** – The end-to-end journey (Invites,
   E-Signatures, Verification, Collaboration).
2. **[BLOCKCHAIN.md](./BLOCKCHAIN.md)** – The Trust Layer (Polygon anchoring,
   payload hashing, `/verify-chain`).
3. **[MULTITENANT.md](./MULTITENANT.md)** – The Access Layer (RBAC, Tenant
   isolation, Invite token mappings).
4. **[BILLING.md](./BILLING.md)** – The Monetization Layer (Daraja M-Pesa API
   integrations and finalization gating).
5. **[COMMUNICATION.md](./COMMUNICATION.md)** – The Collaboration Layer (chat,
   threads, @mentions, reactions, translation, metrics).
6. **[KENYA_MARKET_IMPLEMENTATION_PLAN.md](./KENYA_MARKET_IMPLEMENTATION_PLAN.md)**
   – The regional market and product strategy.
7. **[MOU-GAE.md](./MOU-GAE.md)** & **[LEGAL-FACTOR.md](./LEGAL-FACTOR.md)** –
   The AI Intelligence & Legal RAG constraints.
8. **[OPERATIONS.md](./OPERATIONS.md)** – DevSecOps, environment setup,
   check-listing, and deployment.
9. **[BUSINESS.md](./BUSINESS.md)** – SaaS monetization, business modeling, and
   target demographics.

## 🛠 Tech Stack

- **Framework:** Deno v2.x + Fresh v1.7.3 (Edge-native, minimal overhead)
- **Database:** PostgreSQL / Supabase (Managed, resilient)
- **Blockchain:** Polygon Amoy Testnet (Smart Contracts via Solidity, Ethers.js)
- **AI/ML:** Gemini API (1.5 Flash for context parsing, text-embedding-004 for
  Semantic Search)
- **Design System:** Brutalist "Trust & Authority" (Navy, Slate, Bronze) using
  Tailwind CSS v3.4.1.

## 🔒 Security Posture (v2026-07-29)

All 40 architecture audit issues resolved across 8 commits:

| Severity | Count | Status   |
| -------- | ----- | -------- |
| Critical | 4     | ✅ Fixed |
| High     | 22    | ✅ Fixed |
| Medium   | 14    | ✅ Fixed |

**Key fixes:** JWT secret enforcement, OTP bypass removal, SQL injection fix,
cross-tenant data isolation on 6 routes, file upload hardening, SSE auth, dev
endpoint production blocking, token blacklist for deactivated users, auth rate
limiting, guest bypass removal, request size limits, password fallback removal.

See [OPERATIONS.md](./OPERATIONS.md#9-security-hardening-summary-v2026-07-29)
for full breakdown.

## 📁 Project Architecture

- `/backend`: Fresh routes, AI services, Blockchain Relayer, and Cron Scheduler.
  Frontend lives in `islands/`, `routes/`, and `components/` within this
  directory.
- `/database`: PostgreSQL connection models and schemas.
- `/contracts`: Solidity smart contract for the MOU Registry.
- `/automation`: Autonomous crons for monitoring MOU obligations.
- `main.ts`: Application entry point.

## 🚦 Getting Started

1. **Environment Setup:** Copy `.env.example` to `.env` and fill in the required
   keys.
2. **Initialize the Database:**
   ```bash
   deno task db:setup
   deno task db:migrate
   ```
3. **Run the Application:**
   ```bash
   ENABLE_CRON=false deno task start
   ```
4. **Quality Gate:**
   ```bash
   deno task check
   ```
5. **Operational Runbook:** See [OPERATIONS.md](./OPERATIONS.md) for startup,
   troubleshooting, env var, and deployment guidance.

## 🔄 CI / CD

GitHub Actions runs on every push: `deno fmt --check`, `deno lint`, and type
checks to enforce code quality before merge.

---

_Built with precision and robust design thinking. Ready for final presentation._
