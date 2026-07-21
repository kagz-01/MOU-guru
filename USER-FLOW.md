# User Flow — End-to-End MOU Execution

## Overview

This document captures the end-to-end user journey for an MOU in MOU-Guru. It details how users are invited to the platform, how they execute cryptographic signatures, and how finalization and verification occur within the multi-tenant architecture.

## 1. The Invitation & Onboarding Flow

When a Tenant Admin wishes to collaborate with an External Party on an MOU:

1. **Invite Generation:** The Admin clicks "Invite Party" on the MOU page. The platform generates a unique `invite_token` and constructs a secure invitation link (e.g., `https://mou-guru.com/mou/[id]?invite_token=abc123XYZ`).
2. **Delivery:** The link is dispatched via Email (Resend) or SMS (Africa's Talking), or directly via **WhatsApp Business API** using pre-approved interactive Meta templates with action buttons. Delivery statuses (Sent, Delivered, Read, Failed) are tracked via webhooks and displayed in real-time on the dashboard.
3. **Contextual Onboarding (The Redirect):** 
   - When the External Party clicks the link, the system detects if they are authenticated.
   - If *unauthenticated*, they are automatically redirected to `/signup?redirect=/mou/[id]?invite_token=abc123XYZ`.
   - The signup page seamlessly retains this redirect state. Once the account is created, the user is immediately routed back to the exact MOU they were invited to.
4. **Auto-Acceptance:** Upon accessing the MOU with a valid `invite_token`, the backend validates the token, marks it as accepted, and formally maps the newly authenticated user to their assigned Party Role.
5. **Signing Deadline Timer:** A real-time countdown timer ensures external parties are aware of hard deadlines. Once the deadline passes, the MOU is locked, and signatures are blocked until renegotiated.

## 2. Identity & KYC Verification (Anti-Fraud)

Before a party can execute a signature, their identity must be verified to prevent impersonation and fraud:

1. **OTP Verification:** For standard MOUs, a simple SMS OTP ensures the signee controls the registered phone number.
2. **KRA PIN Validation:** For B2B agreements, parties must input their Kenya Revenue Authority (KRA) PIN, which is cross-referenced with government databases.
3. **Document & Biometric KYC (Smile ID):** For high-trust agreements, users upload a government-issued ID and a live selfie. The Smile ID integration verifies biometric liveness and matches the face to the document registry, preventing synthetic identities. The verification provider used is logged permanently in the `mou_parties` table for compliance.

## 3. Dynamic E-Signature Execution

The platform now supports a seamless, in-app E-Signature experience:

1. **Opening the Modal:** A user clicks **"Execute Consent"** on a specific binding clause they have been assigned to review.
2. **Choosing the Signature Method:**
   - **Draw Mode:** Users can use a stylus, mouse, or touch screen to draw their signature on a responsive HTML Canvas (optimized with Bezier curves for smooth mobile rendering).
   - **Type Mode:** Users who prefer not to draw can type their full name, which is rendered in a cursive font.
3. **Cryptographic Binding:** 
   - The UI captures the signature as a Base64 image payload (`signature_data`).
   - The payload is sent to `/api/mou/[id]/sign`.
   - The backend stores this image inside the `signature_metadata` JSON column on the MOU's `signed_state`, irrevocably binding that visual signature to that specific clause and timestamp.
4. **Real-Time Co-Signing (SSE):** As parties sign, the signatures are broadcasted via Server-Sent Events (SSE) to all active viewers. The UI updates instantly without requiring a page reload.
5. **Inline Rendering:** The newly executed signature immediately renders directly on the MOU execution document, providing visual proof of consent to all viewing parties.

## 3. Blockchain Sealing & Finalization

Once every assigned party has signed every required binding clause, the MOU is eligible for finalization.

1. **The Finalize Action:** The Tenant Admin clicks **"Seal Protocol"**.
2. **Token Wallet Deduction:** Finalization requires tokens. The UI prompts the user to deduct 1 Token (equivalent to 100 KES) from their organization's pre-funded wallet. The backend processes this via a secure, row-locked atomic transaction.
3. **Hash Generation:** The backend constructs a canonical JSON representation of the MOU (including all Base64 visual signatures, KYC records, and legal parameters) and computes a SHA-256 hash.
4. **Polygon Anchoring:** The hash is transmitted via Ethers.js to the deployed MOU Registry smart contract on the Polygon Amoy Testnet.
5. **State Update:** The MOU transitions to `Active`. The `pqc_hash` and `blockchain_tx_hash` are permanently saved, and a diagonal "SEALED COPY" watermark is applied to the PDF export alongside a full Audit Trail page.

## 4. Cryptographic Integrity Verification

To ensure trust, any party can verify the integrity of the finalized agreement at any time.

1. **Viewing the Audit Log:** At the bottom of a finalized MOU, an immutable audit log displays the timeline of all signatures and the final sealing event.
2. **Blockchain TX Hash:** The Polygon Transaction Hash is clearly displayed alongside a **"POLYGON ANCHORED"** badge.
3. **Real-Time Verification:** Users can click **"Verify Cryptographic Integrity"**.
   - This triggers a call to `/api/mou/[id]/verify-chain`.
   - The backend queries the Polygon blockchain directly to fetch the anchored hash.
   - It compares the on-chain hash with the local database hash and visually confirms to the user if the document remains 100% untampered.

## Why This Matters

This flow protects legal agreements while minimizing friction:
- **Zero Lost Users:** The contextual redirect flow guarantees external invitees never get lost during signup.
- **Accessible Signatures:** The dual-mode (Draw/Type) e-signature pad ensures all users, regardless of device, can execute their consent.
- **Trustless Verification:** The blockchain verification ensures that once an MOU is sealed, no administrator, developer, or external hacker can silently alter the agreed terms or signatures.
