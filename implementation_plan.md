# Master Implementation Plan: MOU-Guru Innovation & Production Readiness

This document outlines the complete roadmap to elevate MOU-Guru from a smart digital agreement tool into a fully autonomous, production-ready "Innovation Agent."

---

## Phase 3: The Autonomous Agent Layer (Feature Enhancements)

This phase transforms the platform from a static repository into an active participant in business relationships.

### 1. Autonomous Milestone & Obligation Trackers
* **Goal**: Extract obligations from text and actively notify parties before deadlines.
* **Implementation**:
  - **[MODIFY]** `/api/mou/analyze.ts`: Expand AI prompt to extract a JSON array of `obligations` (who, what, when).
  - **[NEW]** `db/models/milestone_agent.ts`: Database schema to store parsed milestones.
  - **[NEW]** `cron.ts` / Background Worker: A daily Deno task that checks upcoming milestones and dispatches automated email/Slack alerts via standard webhooks or SMTP.

### 2. Live Multi-Party Negotiation Island (The AI Mediator)
* **Goal**: Real-time collaborative drafting where the AI acts as an impartial mediator to resolve disputes.
* **Implementation**:
  - **[NEW]** WebSocket Server integration in Deno/Fresh for real-time syncing.
  - **[NEW]** `islands/NegotiationIsland.tsx`: A live collaborative text editor.
  - **[NEW]** `/api/mou/mediate.ts`: An endpoint where users can click "Suggest Compromise." The AI reads both parties' conflicting comments and generates a middle-ground clause.

### 3. "What-If" Dispute Simulation
* **Goal**: Allow users to query the AI about potential breach-of-contract scenarios based on their finalized MOU.
* **Implementation**:
  - **[NEW]** `islands/DisputeSimulator.tsx`: A chat interface on finalized MOUs.
  - **[NEW]** `/api/mou/simulate.ts`: RAG-based endpoint. It feeds the signed MOU context + the user's scenario ("Party B missed payment") to Gemini/Ollama to generate a simulated legal risk report.

---

## Phase 4: Decentralized Trust & Immutable Verification

To completely eliminate reliance on our central database for proving document authenticity.

### 1. Smart Contract / Blockchain Ledger Export
* **Goal**: Mint finalized MOU hashes to a public blockchain (e.g., Polygon) for mathematically indisputable proof of existence.
* **Implementation**:
  - **[NEW]** Integration with `ethers.js` or `viem` in Deno.
  - **[MODIFY]** `routes/api/mou/[id]/finalize.ts`: After generating the PQC seal, trigger a transaction to a simple smart contract (e.g., `storeHash(mouId, pqcHash)`).
  - **[NEW]** `routes/mou/[id]/verify.tsx`: A public page where anyone can upload a downloaded MOU PDF, re-hash it, and verify it against the blockchain without needing an MOU-Guru account.

---

## Phase 5: Production Readiness & Enterprise Security

Before onboarding real enterprise clients, the application infrastructure must be hardened.

### 1. Authentication & Role-Based Access Control (RBAC)
* **Current State**: Basic cookie/session auth.
* **Implementation**:
  - Integrate OAuth2 / SSO (Google, Microsoft) which is a hard requirement for enterprises.
  - Implement strict RBAC: `Viewer`, `Editor`, `Signatory`, `Admin`. Ensure users can only modify MOUs they have explicit permissions for.

### 2. Database Hardening & Migrations
* **Implementation**:
  - Move away from `MOCK_DB=true`.
  - Set up a managed PostgreSQL database (e.g., Supabase, Neon, or AWS RDS).
  - Ensure all database interactions use parameterized queries to prevent SQL injection (already mostly handled, but requires a full audit).
  - Configure automated daily backups.

### 3. Performance & Asset Optimization
* **Implementation**:
  - Run Fresh's ahead-of-time (AOT) build process.
  - Configure a global CDN (Cloudflare or Vercel) for static asset caching.
  - Add rate-limiting to all AI endpoints (`/api/mou/analyze`, etc.) to prevent abuse of the local Ollama instance or Gemini API quotas.

### 4. End-to-End (E2E) Testing Pipeline
* **Implementation**:
  - Set up Playwright for automated browser testing (simulating the split-signing workflow).
  - Set up GitHub Actions CI/CD to run `deno lint`, `deno check`, and E2E tests automatically on every push.

---

## User Review Required

> [!IMPORTANT]
> To execute this entire roadmap requires significant effort. We should prioritize based on what will "wow" your users the most right now.

**Open Questions for You:**
1. **Which feature in Phase 3 is the absolute highest priority for you?** (The AI Mediator, the Milestone Tracker, or the Dispute Simulator?)
2. **Blockchain:** Do you want to build the Blockchain export (Phase 4) next to secure the trust layer, or focus purely on the AI agent features first?
3. **Database:** Should we tackle connecting to a real production database now, or keep building features in the local `MOCK_DB` mode to move faster?
