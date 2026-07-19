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
- **Semantic RAG Search:** Allows users to query the MOU database using natural
  language (e.g., "show data sharing agreements with government bodies") via
  Gemini Embeddings and cosine similarity.
- **Hybrid Blockchain Anchoring (Polygon Amoy):** Hashes finalized MOUs and
  anchors them to a smart contract to guarantee tamper-proof cryptographic
  verification without exposing PII.
- **Autonomous Notification Engine:** Cron-driven scheduler that dispatches
  reminders via Email (Resend), SMS (Africa's Talking), and In-App alerts.
- **Runtime Experience Orchestration:** AI-generated MOU experience profiles are
  now persisted in the database and published live via SSE so the dashboard
  reflects runtime state rather than a one-time snapshot.
- **Daraja M-PESA Pay-Per-Document Billing:** Integrated STK Push for Kenyan
  mobile payments with pay-per-document and premium feature gating.

## 🛠 Tech Stack

- **Framework:** Deno + Fresh (Edge-native, minimal overhead)
- **Database:** CockroachDB (Distributed SQL, resilient)
- **Blockchain:** Polygon Amoy Testnet (Smart Contracts via Solidity, Ethers.js)
- **AI/ML:** Gemini API (1.5 Flash for context parsing, text-embedding-004 for
  Semantic Search)
- **Design System:** Brutalist "Trust & Authority" (Navy, Slate, Bronze) using
  Tailwind CSS v4.
- **Notifications:** Resend (Email), Africa's Talking (SMS).

## � Identity Verification Phase

- Added party-aware verification flows for MOU execution: `verify-party`, OTP
  delivery, and `identity/verify` endpoints.
- Persist verification status on `mou_parties` and expose it through the MOU
  refresh API so UI components can display party trust state.
- Enforced identity checks in signing and finalization workflows when a party
  has an active verification status.
- Added integration test coverage for the complete verify -> sign -> finalize
  path.

## �📂 Project Architecture

- `/backend`: Fresh routes, AI services, Blockchain Relayer, and Cron Scheduler.
- `/frontend`: Preact Islands (Interactive UI components), Layouts.
- `/database`: CockroachDB connection models and schemas.
- `/contracts`: Solidity smart contract for the MOU Registry.
- `/automation`: Autonomous crons for monitoring MOU obligations.
- `main.ts`: Application entry point.

## 🚦 Getting Started

1. **Environment Setup:** Copy `.env.example` to `.env` and fill in the required
   keys:
   - `GEMINI_API_KEY` (Required for AI synthesis and semantic search)
   - `RELAYER_PRIVATE_KEY` (Server wallet for blockchain anchoring)
   - `MOU_REGISTRY_ADDRESS` (Deployed Polygon contract)
   - `DATABASE_URL` (CockroachDB connection string)
   - `JWT_SECRET` (Strong random secret for auth tokens)

2. **Initialize the Database:**
   ```bash
   deno task db:setup
   ```

3. **Run the Application:**
   ```bash
   # Run without agents (safe for UI dev)
   ENABLE_CRON=false deno task start

   # Run with agents enabled
   ENABLE_CRON=true deno task start
   ```

4. **Operational Runbook:** See [OPERATIONS.md](./OPERATIONS.md) for startup,
   troubleshooting, env var, and deployment guidance.

5. **Deploy Smart Contract (Optional):**
   ```bash
   npx hardhat run contracts/deploy.ts --network amoy
   ```

## 🎓 Academic Viability

This project addresses key computer science domains:

1. **Distributed Systems:** CockroachDB and Blockchain integrations.
2. **Artificial Intelligence:** RAG, NLP embeddings, and context-window
   synthesis.
3. **Security:** Cryptographic hashing (SHA-256) and Role-Based Access Control.
4. **Software Engineering:** Modern full-stack architecture using Edge computing
   (Deno).

---

_Built with precision and robust design thinking. Ready for final presentation._
