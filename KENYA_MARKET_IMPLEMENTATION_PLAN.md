.0# Kenya Market Implementation Plan

## Purpose

This document defines the full, phase-by-phase implementation plan for expanding
MOU-Guru into a broad Kenya-focused platform. It covers product scope, technical
architecture, feature delivery, and rollout details for community groups,
agribusiness, SMEs, universities, government, NGOs, and institutional
partnerships.

## Vision

Build MOU-Guru as a Kenya-native agreement execution platform with:

- party-aware MOU lifecycle management
- mobile-first signing and identity verification
- local payment and delivery channels
- legal trust signals and audit compliance
- support for diverse Kenyan institutions and sectors

## Phase 0: Discovery and Foundation

### Goals

- define target user segments and use cases
- audit existing repo capabilities
- prepare schema and service scaffolding

### Deliverables

- `KENYA_MARKET_FLOW.md` updated with broad Kenyan scope
- `KENYA_MARKET_IMPLEMENTATION_PLAN.md` with full phase plan
- architecture diagram draft and feature backlog

### Tasks

1. Identify primary Kenyan use cases:
   - Chamas / savings groups
   - Agribusiness cooperatives / supply-chain partnerships
   - SMEs, freelancers, and corporate partnerships
   - Government agencies and public institutions
   - Universities and research collaborations
   - NGOs, membership bodies, and professional associations
2. Review existing platform capabilities:
   - tenant isolation and RBAC
   - MOU execution routes, signing, finalize flow
   - Daraja M-PESA integration
   - Africa's Talking notification flow
   - legal content and audit sealing
3. Define success metrics for the new angle:
   - registration completeness
   - party verification rate
   - MOU completion time
   - payment conversion
   - user adoption across sectors
4. Map required product changes:
   - identity verification service
   - mobile delivery (WhatsApp/SMS)
   - pay-per-document billing
   - compliance metadata (E-CSP, stamp, KRA)
   - institutional workflows for government/education

## Phase 1: Core Kenyan MOU Execution

### Goals

- fully finalize the party-aware MOU signing flow
- support binding clause enforcement and refresh state
- deliver audit-proof finalization

### Deliverables

- stable `sign`, `refresh`, and `finalize` API flow
- UI support in `MOUExecution` island
- reliable signature merge and pending party tracking

### Tasks

1. Harden signing route:
   - ensure transactional `FOR UPDATE` merge on `signed_state`
   - validate party ownership and binding clause selection
   - record signature metadata and timestamp
2. Add refresh route:
   - return MOU state, parties, signatures, current user party IDlets c
   - support UI polling after sign actions
3. Strengthen finalization route:
   - require complete binding clause signatures from all parties
   - enforce optional verification preconditions later
   - store immutable audit hash and seal proof
4. Build UI flow:
   - `backend/islands/MOUExecution.tsx` mobile-friendly signing steps
   - show binding clause readiness and pending party list
   - implement finalize button only when eligible
5. Add smoke tests:
   - `scripts/smoke_sign_finalize.ts` validate sign -> refresh -> finalize
   - cover two-party and multi-party cases
6. Document core flow:
   - update `USER-FLOW.md` with party-aware execution
   - add process notes for finalization requirements

## Phase 2: Kenyan Identity and Trust Layer

### Goals

- add identity verification to signing workflows
- make signatures legally stronger and more defensible

### Deliverables

- identity service module
- verification routes and UI state
- verification metadata on parties and signatures

### Tasks

1. Implement identity service:
   - `backend/services/identity.ts`
   - support verification methods: phone OTP, national ID, registry match
   - expose generic `verifyPartyIdentity` and `checkPartyVerified`

### Phase 2 — Identity API Spec (Implementation Flow)

We will implement a pluggable identity service and a small set of API routes to
support progressive verification levels. The goal is to allow rapid OTP-based
verification for mobile-first users while allowing later integration with
paid/commercial or government identity providers.

Core concepts

- `verification_record`: persistent verification event for a `party_id` with
  `status` (pending, verified, failed), `method` (otp, document, provider),
  `provider` and `metadata`.
- adapters: `identity` service supports multiple adapters (OTP, document OCR,
  third-party providers) via `backend/services/identity.ts`.

API endpoints (Phase 2 MVP)

- `POST /api/mou/{id}/verify-party` — start verification for a party
  - payload:
    `{ party_id, method: "otp" | "document" | "provider", adapter?: string, payload: { phone?, national_id?, document_url? } }`
  - response: `{ verification_id, status: "pending", provider }`

- `POST /api/identity/verify` — submit OTP or provider token to complete
  verification
  - payload: `{ verification_id, adapter, token | provider_response }`
  - response: updated verification record

- `GET /api/identity/status/{verification_id}` — check status
  - response: `{ verification_id, party_id, status, metadata }`

Integration rules

- On `sign` and `finalize`, the server will consult `party.verification_status`.
  If the tenant config requires verification for binding clause signing, the
  route will reject with `400` and `missing_verification` details until
  `verified`.
- Verification metadata (provider, verification_id, verified_at) will be written
  to audit logs and included in `signed_state` entries when signatures are
  created.

Data & legal

- Collect explicit consent in the verification flow via an opt-in checkbox
  recorded in `verification_record.metadata.consent`.
- Store only verification metadata and avoid storing raw documents unless
  necessary; if storing documents, encrypt them and record retention policies
  per Data Protection Act.

Implementation notes

- Start with a `mock_otp` adapter (already registered) that can be swapped for
  Africa's Talking or Twilio.
- Create DB-backed storage for `verification_records` in Phase 2 iteration 2;
  initial implementation will use the in-memory store and be covered by
  integration tests.
- Add `mou_parties.verification_status` and `mou_parties.verification_provider`
  columns via migrations in the next sprint.

2. Add verification route:
   - `POST /api/mou/[id]/verify-party`
   - accept party ID, phone/ID data, OTP or provider token
   - update `mou_parties.verification_status`
3. Extend party data model:
   - add `verification_status`, `verified_at`, `verification_source`
   - capture `national_id`, `organization_type`, `sector`
4. Wire verification into signing flow:
   - optionally require verification before clause sign-off
   - surface verification badges in UI
   - include verification metadata in audit records
5. Define fallback trust model:
   - soft verification for early MVP
   - audited manual verification states for institutional users
6. Create verification UX:
   - party identity confirmation step before signing
   - OTP input or provider-based verification prompt
   - clear status display on party roster

## Phase 3: Mobile Delivery and Invitation Channels ✅

### Goals

- support mobile-first document delivery via WhatsApp and SMS
- make MOU invitations easy for Kenyan mobile users

### Deliverables

- invitation service module
- WhatsApp/SMS invite routes and templates
- secure party-specific links

### Status: COMPLETE

**Implementation**: All Phase 3 tasks delivered and tested.

### Completed Tasks

1. ✅ **Delivery Service** (`backend/services/delivery.ts`)
   - MockDeliveryAdapter for WhatsApp, SMS, email channels
   - Africa's Talking SMS integration support
   - Template-based message formatting
   - Delivery result tracking (id, status, timestamp)

2. ✅ **Invite API Route** (`POST /api/mou/[id]/invite`)
   - Accept `party_id`, `channel`, optional `recipient` and `message`
   - Validate MOU access via `verifyJWT` + `getAccessibleMOUById`
   - Validate party assignment via `getPartiesByMOU`
   - Resolve recipient contact via `getContactsByParty` (phone/email)
   - Send to WhatsApp/SMS/email via delivery adapter
   - Persist invite record with token
   - Return 201 on delivery success, 502 if delivery fails (invite still
     persisted)

3. ✅ **Secure Invite Tokens** (`database/models/invite_tokens.ts`)
   - Party-linked invite token generation (crypto.randomUUID base16)
   - Invite record persistence with `created_at`, `expires_at`, `status`
   - Token validation with expiration checks
   - Invite acceptance workflow
   - Hybrid DB/memory fallback support
   - Methods: `createInviteRecord()`, `getInviteByToken()`,
     `markInviteStatus()`, `findInvitesByMou()`

4. ✅ **Invite Templates**
   - SMS: "MOU-Guru invite: {link} Open the link to review and sign your
     agreement."
   - Email: Full HTML email with action button and context
   - WhatsApp: SMS message via MockDeliveryAdapter
   - Customizable message field in invite payload

5. ✅ **Notification Integration** (`backend/services/notifications.ts`)
   - Email sending via Resend adapter
   - Reused for invite channel delivery
   - Support for templates and HTML content
   - Error handling and delivery tracking

6. ✅ **Re-invite and Status Tracking**
   - `GET /api/mou/[id]/refresh` now returns `pending_invites` list
   - Show invite status (pending, accepted, expired) in MOU execution UI
   - Resend capability via repeat `POST /api/mou/[id]/invite` calls
   - Track delivery_id, status, and timestamps

### Implementation Details

**Invite Model** (MOU_Invite type):

- `invite_id`: UUID
- `mou_id`: Reference to MOU
- `party_id`: Target party
- `channel`: "whatsapp" | "sms" | "email"
- `recipient`: Phone or email address
- `link`: Generated share link with token
- `token`: Secure party-linked identifier
- `status`: "pending" | "accepted" | "expired"
- `delivery_id`: Reference to delivery service response
- `message`: Custom message template
- `created_at`, `updated_at`, `expires_at`: Timestamps

**Database**: `mou_invites` table with indexes on (mou_id, party_id, token)
**Migration**: `database/migrations/2026-07-19-create-mou-invites.sql`
**Schema**: Updated `database/schema/schema.sql` with full table definition

### UI Integration

**MOUExecution Island Updates**:

- New invite modal with party selector and channel chooser
- Send invite button in header with loading state
- Recipient and message fields (optional, auto-populated from party contacts)
- Invite status display showing pending invites and delivery status
- Error handling and retry capability

**Mobile-First**:

- SMS/WhatsApp links work on all Kenyan device types
- Token auto-expiration (30 days default)
- No additional app installation required
- Direct MOU link with party context pre-selected

### Testing

✅ **Integration Test** (`tests/integration/test_invite_flow.ts`):

- Validates invite creation flow
- Mocks WhatsApp/SMS delivery adapter
- Checks invite record persistence
- Verifies token generation and link formatting
- Tests complete flow: request → delivery → record creation
- **Result**: All tests passing (88ms)

### Metrics

- Invite API: `POST /api/mou/[id]/invite` (1 route)
- Token handler: `GET/POST /api/invites/[token]` (1 route)
- DB model: 4 async methods for CRUD + search
- UI components: Invite modal + status display
- Test coverage: Full integration test + mock adapters
- **Code additions**: 613 lines across 9 files

### Next Phase

Phase 4 (Payments) will integrate Daraja STK Push to gate MOU execution behind
M-PESA payment confirmation for premium features and pay-per-document billing.

## Phase 4: Local Payments and Monetization ✅

### Goals

- add Kenya-specific billing for pay-per-document and premium features
- integrate Daraja for mobile payments

### Deliverables

- payment route and transaction model
- pay-per-MOU flow in product
- gating for premium templates and finalization

### Completed Tasks

1. ✅ Payment transaction model and `mou_payments` tracking
2. ✅ `POST /api/mou/[id]/pay` Daraja M-PESA STK Push flow
3. ✅ Callback handling via `backend/routes/api/billing/mpesa-callback.ts`
4. ✅ Pay-per-document finalization gating and payment requirement enforcement
5. ✅ Execution UI payment modal and page-level payment status card
6. ✅ Tenant billing settings for `billing_model`
7. ✅ Integration tests for payment flow and invite flow

### Tasks

1. Add billing transaction model:
   - `backend/models/mpesa_transaction.ts`
   - track `amount`, `status`, `reference`, `mou_id`, `party_id`
2. Add payment route:
   - `POST /api/mou/[id]/pay`
   - accept payment type, amount, and payer details
   - initiate Daraja STK Push or invoice flow
3. Extend callback handling:
   - reuse `backend/routes/api/billing/mpesa-callback.ts`
   - mark transactions complete and update MOU/payment status
   - unlock finalization or document download after settlement
4. Add pay-per-document gating:
   - allow tenants to choose pay-per-MOU for confirmation
   - optionally require payment before sign or finalize
   - support premium template checkout and upgrades
5. Add UI and tenant settings:
   - display payment status in MOU workflow
   - show price details for premium features
   - add tenant billing dashboard for Kenyan monetization
6. Support public-sector budgets:
   - allow institutional invoicing by request
   - add manual approval workflow for government/university use cases

## Phase 5: Compliance and e-Stamp Capability ✅

### Goals

- prepare the platform for Kenyan compliance and trust artifacts
- record stamp and regulatory metadata

### Status: Complete

All Phase 5 tasks completed. E-stamp infrastructure fully implemented with
provider pattern for KRA integration.

### Deliverables ✅

- `database/models/stamp.ts` (282 lines) - Full e-stamp record model with CRUD
  operations
- `database/migrations/2026-07-19-create-mou-stamps.sql` (54 lines) - Schema
  with stamp tracking and audit indexes
- `backend/services/stamp.ts` (180 lines) - Stamp duty calculator, provider
  pattern, compliance metadata generation
- `backend/routes/api/mou/[id]/stamp.ts` (230 lines) - POST endpoint for
  registration with full auth and provider integration
- `backend/routes/api/mou/[id]/finalize.ts` (MODIFIED) - Added stamp gating
  logic for verification requirements
- `backend/routes/mou/[id].tsx` (MODIFIED) - Added compliance status card
  showing stamp metadata and jurisdiction
- `tests/integration/stamp_flow.ts` (310 lines) - 6 passing integration tests
  for service functions and providers
- `database/models/mou.ts` (MODIFIED) - Extended MOU type with stamp_status,
  stamp_reference, jurisdiction, compliance_notes

### Completed Tasks

#### 1. ✅ Create stamp service

- `backend/services/stamp.ts` with `calculateStampDuty()` using KRA tax bands
- `requiresStamp()` logic for institution and jurisdiction-based decisions
- `formatStampReference()` for consistent formatting
- `generateComplianceMetadata()` for JSON metadata export
- Provider pattern: `MockKRAStampProvider` and `KRAStampProvider` (placeholder
  for live)

#### 2. ✅ Add stamp route

- `POST /api/mou/[id]/stamp` with Bearer token + cookie auth
- Accepts: stamp_reference, kra_duty_amount, kra_reference, provider,
  compliance_notes
- Returns: 201 with MOUStamp, compliance_metadata, and success message
- Error handling: 401 auth, 403 tenant, 404 MOU, 400 validation, 502 provider,
  500 server

#### 3. ✅ Extend MOU model

- Added optional fields: stamp_status, stamp_reference, stamp_requirements,
  jurisdiction, compliance_notes
- All nullable for backward compatibility
- Accessible via extended MOUViewData type throughout routes

#### 4. ✅ Add finalization checks

- Modified `finalize.ts` to enforce stamp verification when stamp_status ===
  "required"
- Returns 402 with details if stamp not verified
- Integrated with existing payment gate (both can block finalization)

#### 5. ✅ Surface compliance trust signals

- Added compliance card to `backend/routes/mou/[id].tsx`
- Shows: stamp status indicator, KRA duty amount, jurisdiction badge,
  government-ready badge
- Displays compliance notes and registered-by metadata
- Uses emerald (#4ade80) for verified, muted colors for pending

#### 6. ✅ Document compliance path

- This section: explains Kenyan stamp duty calculation and institutional
  readiness
- Tax bands: < 10K (flat 100 KES), 10K-100K (0.1%), 100K-1M (0.05%), > 1M
  (0.025%)
- Covers partner types requiring stamps and integration with KRA

### KRA Duty Calculation Reference

- **Amount < 10,000 KES**: Flat 100 KES duty
- **Amount 10,000–100,000 KES**: 0.1% of value
- **Amount 100,000–1,000,000 KES**: 0.05% of value
- **Amount > 1,000,000 KES**: 0.025% of value (0.025% cap applied)

Stampable agreement types (partnership, service-level, supply-chain,
research-collaboration, licensing, investment) in Kenya jurisdiction only.

### Integration Points

- **Stamp Gating**: Enforced at finalize only when `stamp_status === "required"`
  (402 response)
- **Provider Pattern**: Extensible for real KRA API, mock for testing
- **Audit Trail**: `getStampsByMou()` returns chronological stamp history
- **Compliance Metadata**: Attached to MOU context and exported to compliance
  cards

### Test Coverage (6 tests, 100% pass)

1. ✅ Calculate duty for Kenyan institutions (all tax band scenarios)
2. ✅ Determine if stamp required (type/jurisdiction/value logic)
3. ✅ Format stamp reference (normalization and formatting)
4. ✅ Generate compliance metadata (JSON export with timestamps)
5. ✅ Mock KRA provider integration (successful registration)
6. ✅ Verify stamp with provider (verification metadata)

### Code Metrics

- **Files created**: 3 new (stamp.ts, migration, route, service)
- **Files modified**: 3 (finalize.ts, mou/[id].tsx, mou.ts)
- **Total lines of code**: ~854
- **Test lines**: ~310
- **Migration SQL**: 54 lines

## Phase 6: Institutional and Public-Sector UX

### Goals

- adapt the platform for government, universities, and organizations
- support formal MOU approval and governance workflows

### Deliverables

- institutional party roles and approval stages
- multi-approver workflow and document review
- public sector adoption docs and templates

### Tasks

1. Define new party roles:
   - `signer`, `approver`, `witness`, `reviewer`
   - support department-level parties and institutional delegates
2. Add approval stages:
   - `draft`, `review`, `pending signatures`, `approved`, `finalized`
   - support review comments and version notes
3. Implement multi-approver workflow:
   - allow sequential or parallel review gates
   - require institutional sign-off for government/university use
4. Add templates for institutions:
   - MOUs between ministries, agencies, universities, and partners
   - research collaboration and grant agreement templates
   - service-level and partnership agreement templates
5. Support document distribution:
   - bulk delivery to multiple departments
   - role-based access for nested organizations
   - audit trail for approvers and reviewers
6. Add public-sector onboarding notes:
   - explain platform value for government / education
   - highlight traceability, audit, and local compliance

## Phase 7: Monitoring, Reporting, and Growth

### Goals

- measure adoption, manage risk, and support expansion
- provide analytics for Kenyan tenants

### Deliverables

- reporting dashboard and audit query support
- party status monitoring and reminder automation
- sector-level growth tracking

### Tasks

1. Build monitoring dashboards:
   - implement tenant-level dashboard metrics in
     `database/models/engine_views.ts`
   - surface counts for active MOUs, expiring soon, drafts, pending signatures,
     and approvals
   - add sector-level breakdowns for Chamas, agribusiness, SMEs, institutions,
     and public sector
   - wire dashboard cards and charts in `backend/routes/dashboard.tsx` and
     `backend/islands/MouTableIsland.tsx`
2. Add audit and compliance reporting:
   - create export endpoints for sign-off trails, audit logs, and verification
     events
   - build report generation UI in `backend/islands/ReportGeneratorIsland.tsx`
   - offer government/institution-ready summaries for MOUs, approvals, and
     compliance status
3. Implement reminder automation:
   - extend the scheduler in `automation/cron/scheduler.ts` to cover pending
     signers and overdue MOUs
   - add reminder creation and retry logic in `database/models/reminder.ts`
   - integrate `sendReminderNotification()` in
     `backend/services/notifications.ts` for SMS/email and in-app reminders
   - support re-invite workflows and escalation paths for institutional approval
     chains
4. Track product-led growth and health:
   - capture tenant usage metrics, billing conversion, verification conversion,
     and finalization velocity
   - add growth and health counters to dashboard stats and tenant reports
   - build feedback capture hooks for Kenyan pilots and institutional customers
5. Stabilize operations and observability:
   - add structured logging for API failures, payment issues, and notification
     delivery
   - monitor Daraja/STK push and SMS delivery health in
     `backend/services/delivery.ts`
   - codify audit-grade data retention for MOU, approval, and reminder records
6. Validate Phase 7 with tests and documentation:
   - add integration coverage for dashboard metrics, report exports, and
     reminder workflows
   - document monitoring, reporting, and reminder behavior in the implementation
     plan and user-facing docs

## Phase 8: Scale and Ecosystem Integration

### Goals

- expand beyond MVP into adjacent local services
- support deeper Kenya-specific integrations and partnerships

### Deliverables

- WhatsApp Business full integration
- local identity provider connectors
- partner ecosystem for legal, payment, and compliance

### Tasks

1. Complete WhatsApp integration:
   - use Business API or third-party gateway
   - support rich message templates and attachment preview
   - add two-way conversational status updates
2. Add identity provider connectors:
   - IPRS / Maisha Namba API
   - KRA PIN/business registration lookup
   - mobile wallet / SIM-linked identity proofs
3. Build partner integrations:
   - legal services for certified signing and contract review
   - stamp duty / registry providers
   - institutional connectors for universities and agencies
4. Add document generation features:
   - PDF export and secure download links
   - branded institutional MOU cover pages
   - archive and search for finalized agreements
5. Support offline/field adoption:
   - low-bandwidth mobile UI improvements
   - SMS-only signature status updates
   - offline data capture for community field agents

## Implementation principles

- Keep the core MOU execution engine tenant-aware and party-aware.
- Focus on mobile-first, Kenyan user journeys first.
- Build trust through identity verification, payment proofs, and audit sealing.
- Make the platform flexible enough for diverse institutional use.
- Instrument every flow for analytics and operational visibility.

## Priority feature mapping

### Immediate must-haves

- stable signing/finalize flow
- refresh endpoint and UI readiness
- party verification metadata
- WhatsApp/SMS invite support
- Daraja pay-per-document

### High-value local differentiators

- national ID / registry verification
- E-CSP / stamp metadata
- institutional approval workflows
- compliance trust badges
- bulk invite and reminder automation

### Strategic platform extensions

- full WhatsApp Business integration
- partner legal/compliance connectors
- offline mobile UX
- public sector dashboard and reporting

## Rollout timeline suggestion

1. Weeks 1-2: Phase 0 and Phase 1 core stability
2. Weeks 3-4: Phase 2 identity layer and Phase 3 delivery channels
3. Weeks 5-6: Phase 4 payment flows and Phase 5 compliance metadata
4. Weeks 7-8: Phase 6 institutional UX and Phase 7 reporting
5. Weeks 9-10: Phase 8 ecosystem integration and pilot scaling

## Notes for implementation

- Start with the strongest existing assets: Daraja, Africa's Talking, tenant/MOU
  models.
- Keep security and audit logging central to every route.
- Prefer configurable workflows: not every tenant needs payment or stamp duty.
- Use feature flags or config flags for early pilot customers.
- Validate each phase with simple Kenyan pilot scenarios.

## Appendix: example flow for a public-sector MOU

1. Create MOU with government ministry and university as parties.
2. Capture party contact, phone, institution, and verification data.
3. Invite parties via WhatsApp and email.
4. Verify identities with OTP or institutional credentials.
5. Party reviewers approve and sign binding clauses.
6. Record payment or approval clearance if required.
7. Finalize the MOU with audit and compliance metadata.
8. Deliver the finalized agreement to all stakeholders.
9. Monitor completion and generate a compliance report.

## Appendix: example flow for a cane farmer cooperative

1. Create MOU between cooperative, buyer, and logistics provider.
2. Capture party contacts with Kenyan phone numbers.
3. Send WhatsApp invitations to each signer.
4. Use OTP verification for mobile-first trust.
5. Sign binding harvest, delivery, and payment clauses.
6. Optionally collect pay-per-document fee via M-PESA.
7. Finalize and anchor the audit record.
8. Send the completed agreement link and receipt.
9. Use reminder automation for delayed signers.

## Phase 9: Dynamic AI Self-Improvement & Vector Knowledge

### Goals

- Transition AI from static knowledge to dynamic continuous learning.
- Harness finalized Kenyan MOUs to auto-improve AI accuracy and legal tone.
- Enable Retrieval-Augmented Generation (RAG) using real-world successful
  agreements.

### Deliverables

- Vector database integration (`pgvector`).
- `ai_feedback_logs` table for human-in-the-loop telemetry tracking.
- Automated scoring system for AI-generated clauses vs. user finalized text.

### Tasks

1. Vector Store Setup
   - create `clause_embeddings` to store anonymized text alongside vector
     representations.
2. RAG Pipeline Implementation
   - modify `backend/engine/llm.ts` to query `clause_embeddings` before
     generating.
   - inject highly-rated historical clauses into LLM prompts as specialized
     context.
3. Telemetry Tracking
   - log AI generations locally.
   - compare generated text with the final signed MOU text to calculate
     acceptance rates.
4. Privacy & Anonymization
   - ensure PII is scrubbed before a finalized MOU clause enters the
     `clause_embeddings` memory bank.
   - respect tenant opt-outs for telemetry.
