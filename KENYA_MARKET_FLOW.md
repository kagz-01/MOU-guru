# MOU-Guru Kenya Market Implementation Flow

## Purpose

This document answers whether MOU-Guru already supports Kenyan market needs, and
defines the implementation flow for the remaining local features.

The platform is intended to be a Kenya-first MOU execution system that works
for:

- Chamas / savings groups and community groups
- Agribusiness cooperatives and supply chain partners
- SMEs, freelancers, and corporate partnerships
- Government agencies, universities, and public institutions
- NGOs, professional services, and membership organizations

## What MOU-Guru already supports

### Existing Kenya-specific capabilities

- **M-PESA billing** via Safaricom Daraja for subscription upgrades.
- **SMS notifications** through Africa's Talking.
- **Kenyan legal context** seeded in the platform and used by AI/legal search.
- **Multi-tenant party-aware MOU execution** with binding clause sign-off.
- **Cryptographic audit sealing** and finalization with blockchain anchoring
  support.
- **Tenant isolation and RBAC** for Kenyan organization workflows.

### Relevant repo areas

- `backend/services/daraja.ts`
- `backend/routes/api/billing/subscribe.ts`
- `backend/routes/api/billing/mpesa-callback.ts`
- `backend/services/notifications.ts`
- `backend/routes/api/mou/[id]/sign.ts`
- `backend/routes/api/mou/[id]/finalize.ts`
- `backend/routes/api/mou/[id]/refresh.ts`
- `backend/scripts/seed_kenya_laws.ts`

## What is not yet fully implemented

### Missing Kenya-first features

- **WhatsApp invitation and signature delivery** for mobile-first workflow.
- **National ID verification** via IPRS or Maisha Namba.
- **Certified e-signature / E-CSP attestation** for Kenyan signature law.
- **E-stamp / KRA stamp duty workflow** for duty-bearing agreements.
- **OTP-based mobile signing verification** as a local trust layer.
- **Pay-per-document M-PESA microtransactions** for SMEs, institutions, and
  community groups.
- **Group signing workflows** designed for large institutions, membership
  organizations, and community networks.
- **Offline / low-bandwidth UX** optimized for rural and public-sector Kenyan
  adoption.

## Kenya implementation flow

### 1. Create and configure the MOU

- The user creates/selects a Kenyan MOU template.
- The user marks binding clauses using `binding_metadata`.
- The platform stores the MOU as tenant-scoped with local metadata.

### 2. Register parties and capture Kenyan identity data

- Each party records:
  - `name`
  - `email`
  - `phone` in Kenyan format
  - `national_id` / `Maisha Namba`
- This forms the trust profile required for local execution.

### 3. Verify identity before signing

- Add identity verification service:
  - `backend/services/identity.ts`
  - `backend/routes/api/mou/[id]/verify-party.ts`
- Use local verification sources:
  - IPRS / Maisha Namba provider
  - Phone + OTP match
  - KRA PIN / business registration lookup

### 4. Deliver the MOU via local channels

- Preferred delivery path:
  - WhatsApp Business API
  - SMS fallback via Africa's Talking
  - Email as a secondary channel
- Add invite route:
  - `POST /api/mou/[id]/invite`
  - `backend/services/delivery.ts`

### 5. Mobile-first signing experience

- Party clicks the secure link.
- The system validates party identity via OTP or registry match.
- Party reviews binding clauses and confirms signature consent.
- Signature event is saved in `signed_state` with verification metadata.

### 6. Offer payment and premium features

- Use Daraja for pay-per-document and premium templates.
- Add pay route:
  - `POST /api/mou/[id]/pay`
  - `backend/models/mpesa_transaction.ts`
- Only unlock finalization or download after payment success.

### 7. Finalize with local compliance checks

- Extend finalize flow to require:
  - all binding clauses signed by each party
  - identity verification recorded for each signee
  - payment status completed when required
- Seal the MOU and record proof:
  - `createImmutableAuditHash`
  - `submitMouHashToBlockchain`

### 8. Generate delivery and compliance output

- After finalization, deliver the completed document via WhatsApp/SMS/email.
- Record the execution event in audit logs.
- Optionally attach KRA/e-stamp metadata.

### 9. Surface Kenyan trust signals

- Show badges such as:
  - `OTP verified`
  - `National ID verified`
  - `M-PESA payment confirmed`
  - `Governing law: Kenya`
  - `E-Stamp ready`

## Recommended repo additions

### New services

- `backend/services/identity.ts`
- `backend/services/whatsapp.ts`
- `backend/services/stamp.ts`
- `backend/services/delivery.ts`

### New routes

- `POST /api/mou/[id]/invite`
- `POST /api/mou/[id]/verify-party`
- `POST /api/mou/[i]/pay`
- `POST /api/mou/[id]/stamp`
- Extend `POST /api/mou/[id]/sign` for OTP/identity support

### New data model items

- `mou_parties.verification_status`
- `mou_payments`
- `e_stamp_records`
- `identity_audit_events`
- `signature_tokens`

## Summary answer to the critic

Yes, MOU-Guru already has the core Kenya-specific foundations:

- M-PESA payments
- SMS notifications
- Kenyan legal content
- party-aware MOU signing
- audit sealing

No, it does not yet fully implement the full local delivery and compliance stack
required for a truly Kenya-native platform:

- WhatsApp-based delivery
- national ID / registry verification
- E-CSP signature confirmation
- stamp duty or KRA stamping

This flow defines the implementation path to make MOU-Guru a Kenya-focused,
defensible platform for community groups, agribusiness, SMEs, public
institutions, and wider organizational partnerships.
