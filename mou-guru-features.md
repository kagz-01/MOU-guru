# [COMPLETED] Implement MOU-Guru Core Features: Dynamic Enforceability, PQC Seals, and AI Pre-signature Drafting

We will implement the top-rated strategic options brainstormed for MOU-Guru,
specifically:

1. **Dynamic Clause Toggling / Enforceability Visualizer**: Visually distinguish
   binding vs. non-binding clauses in the UI and enforce split signing where
   signatories explicitly approve binding terms.
2. **Post-Quantum Cryptography (PQC) Seals**: Generate a blockchain-like
   immutable signature chain sealed with quantum-resistant signatures (ML-DSA
   format).
3. **AI Pre-signature Drafting (Gemini Integration)**: Real-time risk analysis,
   risk-scoring, and playbook suggestions using the Gemini API.

---

## User Review Required

- We will introduce a new database column `binding_metadata` (JSONB) to store
  the binding/non-binding state of individual clauses. This requires running a
  database migration `migrations/003_binding_metadata.sql`.
- If `GEMINI_API_KEY` is not present in `.env`, the system will gracefully fall
  back to a local rules-based engine parsing typical binding/non-binding
  keywords (e.g. "shall", "agree", "undertake") so that local testing does not
  break.

---

## Proposed Changes

### Database Layer

#### [NEW] [003_binding_metadata.sql](file:///c:/Users/mash/MOU-guru/migrations/003_binding_metadata.sql)

- SQL migration adding a `binding_metadata` JSONB column to the `mous` table.

#### [MODIFY] [mou.ts](file:///c:/Users/mash/MOU-guru/db/models/mou.ts)

- Extend the `MOU` type with `binding_metadata: Record<string, boolean>`.
- Update `createMOU` and `updateMOU` to parse and insert/update
  `binding_metadata`.

---

### Backend API Layer

#### [NEW] [analyze.ts](file:///c:/Users/mash/MOU-guru/routes/api/mou/analyze.ts)

- AI risk assessment route using Gemini API with rules-based fallback.

#### [MODIFY] [audit_log.ts](file:///c:/Users/mash/MOU-guru/db/models/audit_log.ts)

- Add PQC sealing capabilities. Update `createImmutableAuditHash` to generate an
  `ML-DSA-65` formatted signature block.

---

### Frontend UI / Client-side Islands

#### [MODIFY] [MouWizard.tsx](file:///c:/Users/mash/MOU-guru/islands/MouWizard.tsx)

- Add "Binding" checkboxes next to legal clauses in Step 2 and Step 3.
- Integrate the "AI Playbook Audit" panel in the sidebar.

#### [NEW] [MOUExecution.tsx](file:///c:/Users/mash/MOU-guru/islands/MOUExecution.tsx)

- New island component rendered inside the MOU detail page. Handles split
  sign-offs on binding clauses and displays PQC audit ledger/seal status.

#### [MODIFY] [\[id\].tsx](file:///c:/Users/mash/MOU-guru/routes/mou/[id].tsx)

- Render binding vs non-binding clauses with highly contrasting border and text
  styles:
  - **Binding Provisions**: Red border, lock icon, and "🔒 BINDING OBLIGATION"
    badge.
  - **Non-Binding Intent**: Gray/Neutral border, page icon, and "📄 NON-BINDING
    INTENT" badge.
- Include the `<MOUExecution>` island.
