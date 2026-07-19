# User Flow — Party-Aware MOU Execution in Multi-Tenant Architecture

## Overview

This document captures the end-to-end user flow for managing, signing, and
finalizing a Party-Aware MOU in the new multi-tenant architecture.

The flow emphasizes:

- tenant-aware access control
- party-specific signature authorization
- binding clause enforcement
- fresh state refresh for finalization readiness
- cryptographic and blockchain-backed finalization

## Actors

- `Tenant Admin` / `Editor`: creates, edits, and manages the MOU within an
  organization.
- `Signatory`: assigned to a specific party on the MOU and authorized to sign
  binding clauses.
- `External Party`: counterparty or collaborator linked to the MOU through a
  tenant-aware contact record.
- `System`: enforces data isolation, validates signatures, seals the MOU, writes
  audit logs, and optionally anchors proof on-chain.

## Preconditions

- User is authenticated via JWT and carries a `tenant_id`.
- MOU belongs to the authenticated tenant.
- Parties are assigned to the MOU and mapped to contacts.
- Binding clauses are configured on the MOU using `binding_metadata`.
- The MOU is not finalized yet.

## Key Concepts

### Tenant Isolation

Every request validates tenant context through `verifyJWT` and
`getAccessibleMOUById(id, tenant_id)`.

The architecture enforces:

- tenant-aware queries in the database layer
- middleware-backed JWT tenant context
- per-tenant access to MOUs, parties, and signatures

### MOU Binding Clauses

`binding_metadata` is a boolean map indicating which MOU fields are binding for
finalization.

Example:

```json
{
  "description": true,
  "ip_terms": true,
  "governing_law": false,
  "renewal_terms": false,
  "termination_clause": false
}
```

Only parties that sign every field marked `true` can unlock the finalize action.

### Signed State

The MOU stores signature assertions in `signed_state.parties` as an array of
objects. Each signature entry contains:

- `party_id`
- `name`
- `role`
- `signer_name`
- `signed_at`
- `status`
- `clause`
- `signature_metadata`

This state is used for both UI display and finalization validation.

## Flow: MOU Execution

### 1. Open MOU Page

When a user navigates to `/mou/[id]`:

- the page loads the MOU record, parties, audit logs, and current user's party
  mapping.
- `MOUExecution` island receives:
  - `bindingMetadata`
  - `clauses`
  - `parties`
  - `currentUserPartyId`
  - `initialSignedState`

The execution island renders:

- party signature summaries
- binding clause progress
- sign controls for the current user party
- finalize readiness and error state

### 2. Sign a Binding Clause

When the current user signs a clause:

- the island sends a POST request to `/api/mou/[id]/sign`.
- the request payload includes `party_id`, `signer_name`, and `clause`.

Backend validation in `backend/routes/api/mou/[id]/sign.ts` ensures:

- the request is authenticated and tenant-aware
- the user is linked to a contact
- the contact is assigned to the specified MOU party
- the user can only sign on behalf of their assigned party
- the new signature replaces any existing identical `party_id+clause` entry

The backend updates `signed_state` inside a transaction using `FOR UPDATE` to
prevent stale overwrites.

### 3. Display Signature Progress

After sign actions, the UI updates:

- party signature counts and completion percentage
- clause-level signed status per party
- finalization readiness messages

`MOUExecution` computes:

- `totalBindingClauses`
- `completionPercent` for each party
- whether `allSigned` is true
- `pendingFinalizeParties` for parties missing binding clause signatures

### 4. Refresh Latest State

This endpoint returns:

- latest `mou` record
- current `parties`
- audit log history
- `current_user_party_id`

Additionally, the refresh endpoint now provides server-derived readiness
metadata the UI should use to avoid race conditions during finalize:

- `binding_fields`: array of field names that are designated as binding (from
  `binding_metadata`).
- `total_binding_clauses`: numeric count of binding clauses.
- `pending_parties`: list of parties with any missing binding clauses and the
  `missing_clauses` for each.
- `ready_to_finalize`: boolean indicating whether the MOU meets finalization
  requirements (no pending parties).

The `MOUExecution` island should prefer these server-side values when deciding
whether to show the Finalize action or display pending parties, as they
represent authoritative checks computed using the latest `signed_state`.

The refresh flow ensures the UI stays synchronized with backend state after sign
or finalize actions.

### 5. Finalize the MOU

When the MOU is ready to finalize and the user clicks Finalize:

- `MOUExecution` sends a POST to `/api/mou/[id]/finalize`.
- it includes the current signed signatures in
  `{ signed_state: { signatories } }`.

`backend/routes/api/mou/[id]/finalize.ts` performs:

- tenant-aware authentication and authorization
- loads the MOU and party list
- computes the effective signature map from existing `mou.signed_state` and
  incoming signatories
- determines required binding clauses from `mou.binding_metadata`
- checks every party has signed every required clause
- rejects finalize with `400` if any party is missing binding signatures

If all requirements are met:

- it builds a final `signedState`
- adds `finalized_by`, `finalized_at`, and `binding_metadata`
- computes an immutable audit hash via `createImmutableAuditHash`
- submits the hash to blockchain through `submitMouHashToBlockchain`
- calls `finalizeMOU` and updates MOU status to `Active`
- returns the sealed final state, audit entry, and party signature audit

### 6. Finalization Outcome

Successful finalization results in:

- MOU `status: Active`
- `signed_state` populated with consolidated signature entries
- `finalized_by` and `finalized_at` timestamps
- cryptographic proof sealed in `pqc_hash`
- optional blockchain anchor in `blockchain_tx_hash`
- immutable audit log entry for `FINALIZE`

## Data Paths and Responsibilities

### UI Layer

- `backend/routes/mou/[id].tsx` renders the page layout and passes props into
  `MOUExecution`.
- `backend/islands/MOUExecution.tsx` contains the interactive execution flow.
- `sign` and `finalize` actions are triggered by user interactions and return
  updated state.

### API Layer

- `backend/routes/api/mou/[id]/sign.ts`
  - records party-level signatures
  - merges into `signed_state`
  - enforces party ownership and contact binding

- `backend/routes/api/mou/[id]/refresh.ts`
  - returns latest MOU, parties, audit logs, and user-party mapping

- `backend/routes/api/mou/[id]/finalize.ts`
  - validates binding clause completion
  - seals the agreement
  - writes blockchain and audit proof

### Data Model

- `MOUSignedState`
  - holds an array of party signatures
  - supports repeated sign events by clause
  - is the basis for finalization readiness checks

- `binding_metadata`
  - flags which clauses must be signed by each party
  - drives readiness logic in both UI and finalize route

- `Party` / `Contact`
  - ties authenticated users to party assignments
  - ensures a user can only sign their own party’s agreements

## Multi-Tenant Considerations

This user flow is designed for a multi-tenant SaaS environment where:

- each tenant has isolated MOUs and parties
- authenticated user tokens carry `tenant_id`
- routes enforce tenant scoping on all MOU access
- party-level signature obligations remain confined to the MOU context

The flow avoids cross-tenant leakage by requiring `tenant_id` at both:

- `getAccessibleMOUById(id, tenant_id)` and
- JWT authentication/authorization logic

## Why This Matters

This implementation protects legal agreements while enabling collaborative
execution:

- only assigned party signatories can add authenticated signatures
- binding clause enforcement prevents premature or partial finalization
- refresh and audit flows keep the UI aligned with the source of truth
- the finalization seal preserves a tamper-resistant record for dispute proof

## Glossary

- `MOU`: Memorandum of Understanding
- `binding_metadata`: which clauses are legally binding
- `signed_state`: stored array of signature entries
- `party_id`: party identity within the MOU
- `tenant_id`: tenant isolation key in multi-tenant architecture
- `finalize`: seal the MOU as active and immutable
- `audit log`: immutable record of the agreement lifecycle

## Implementation Notes

- `sign.ts` uses a transaction and `FOR UPDATE` to prevent stale signature
  writes.
- `finalize.ts` merges existing signed state with incoming signatories and
  validates every party.
- `refresh.ts` provides a lightweight sync endpoint for current state and audit
  logs.
- `MOUExecution.tsx` computes readiness and displays pending parties when
  required signatures are missing.

---

This document should serve as the canonical user-flow reference for party-aware
MOU execution in the current multi-tenant architecture.
