# User Flow — End-to-End MOU Execution

## Overview

This document captures the end-to-end user journey for an MOU in MOU-Guru. It
details how users draft documents from templates, negotiate clauses, invite
external parties, execute cryptographic signatures, finalize the document on the
blockchain, and manage obligations via automated reminders.

## 1. Template Selection & Document Editing

The creation process starts in the **Template Library**:

1. **Selection:** Users can browse tiered templates (Public/MOU-Guru defaults,
   Workspace-specific, or Personal templates) or choose to start from a blank
   slate.
2. **Metadata Capture (MOU Wizard):** Users provide basic metadata (Title,
   Dates, Governing Law) and select which clauses are legally binding and
   require cryptographic signatures.
3. **Rich-Text Authoring:** Once initialized, the MOU enters "Draft" mode. Users
   open the **Document Editor** to author the agreement directly in the browser.
4. **M-Guru AI Assistance:** Users can open the AI side-panel to prompt M-Guru
   (e.g., "Draft a non-compete clause suitable for Kenyan law"). The AI streams
   valid HTML directly into the document.
5. **Progressive Clause Consensus:** Rather than locking the whole document
   during negotiation, any party can highlight text and click **"⚑ Flag
   Clause"**. This logs the objection and opens a localized negotiation thread,
   ensuring high-velocity collaboration.

## 2. The Invitation & Onboarding Flow

When a Tenant Admin wishes to collaborate with an External Party on an MOU:

1. **Invite Generation:** The Admin clicks "Invite Party" on the MOU page. The
   platform generates a unique `invite_token` and constructs a secure invitation
   link (e.g., `https://mou-guru.com/mou/[id]?invite_token=abc123XYZ`).
2. **Delivery:** The link is dispatched via Email (Resend) or SMS (Africa's
   Talking), or directly via **WhatsApp Business API** using pre-approved
   interactive Meta templates with action buttons. Delivery statuses are tracked
   via webhooks and displayed in real-time.
3. **Contextual Onboarding (The Redirect):**
   - When the External Party clicks the link, the system detects if they are
     authenticated.
   - If _unauthenticated_, they are automatically redirected to
     `/signup?redirect=/mou/[id]?invite_token=abc123XYZ`.
   - Once the account is created, the user is immediately routed back to the
     exact MOU they were invited to.
4. **Auto-Acceptance:** Upon accessing the MOU with a valid `invite_token`, the
   backend validates the token, marks it as accepted, and formally maps the
   newly authenticated user to their assigned Party Role.
5. **Signing Deadline Timer:** A real-time countdown timer ensures external
   parties are aware of hard deadlines. Once the deadline passes, the MOU is
   locked.

## 3. Identity & KYC Verification (Anti-Fraud)

Before a party can execute a signature, their identity must be verified to
prevent impersonation and fraud:

1. **OTP Verification:** For standard MOUs, a simple SMS OTP ensures the signee
   controls the registered phone number.
2. **KRA PIN Validation:** For B2B agreements, parties must input their Kenya
   Revenue Authority (KRA) PIN, which is cross-referenced with government
   databases.
3. **Document & Biometric KYC (Smile ID):** For high-trust agreements, users
   upload a government-issued ID and a live selfie. The Smile ID integration
   verifies biometric liveness and matches the face to the document registry.

## 4. Dynamic E-Signature Execution

The platform supports a seamless, in-app E-Signature experience with **three
signature methods**:

1. **Opening the Modal:** A user clicks **"Execute Consent"** on a specific
   binding clause they have been assigned to review.
2. **Choosing the Signature Method — Three Modes:**
   - **✏️ Draw Mode:** The default mode. Users draw their signature freehand on
     a responsive HTML Canvas using a mouse, stylus, or finger touch. The canvas
     captures the stroke pixel data in real-time.
   - **🔤 Type Mode:** Users type their full name, which is rendered in a serif
     cursive font and then rasterized into a PNG image on an off-screen canvas.
     This ensures the data structure is always a Base64 PNG — identical to a
     drawn signature — for consistent cryptographic anchoring.
   - **📷 Upload Mode:** Users can upload a photo of their physical handwritten
     signature, a scanned signature, or a transparent PNG. This is ideal for
     users who want to use their official, pen-on-paper signature digitally. The
     file is read with the FileReader API into a Base64 data URL, and the
     preview is shown immediately before submission. Max size: 5MB.
3. **Cryptographic Binding (All three modes produce identical output):**
   - All three methods ultimately produce a Base64 PNG image payload
     (`signature_data`).
   - This payload is stored in the `signature_metadata` JSON column on the MOU's
     `signed_state`, binding the visual signature to that specific party,
     clause, and timestamp.
   - At finalization, this Base64 image data is included **inside the hashed
     payload** before `pqc_hash` is computed, ensuring the visual signature is
     mathematically bound to the document.
4. **Real-Time Co-Signing (SSE):** As parties sign, signatures are broadcasted
   via Server-Sent Events (SSE) to all active viewers. The UI updates instantly.

## 5. Blockchain Sealing & Finalization

Once every assigned party has signed every required binding clause, the MOU is
eligible for finalization.

1. **The Finalize Action:** The Tenant Admin clicks **"Seal Protocol"**.
2. **Token Wallet Deduction:** Finalization requires tokens. The UI deducts 1
   Token (equivalent to 100 KES) from their organization's pre-funded wallet.
3. **Hash Generation:** The backend constructs a canonical JSON representation
   of the MOU (including HTML content, Base64 signatures, KYC records) and
   computes a SHA-256 hash.
4. **Polygon Anchoring:** The hash is transmitted via Ethers.js to the deployed
   MOU Registry smart contract on the Polygon Amoy Testnet.
5. **State Update:** The MOU transitions to `Active`. The `pqc_hash` and
   `blockchain_tx_hash` are permanently saved.

## 6. Cryptographic Integrity Verification

To ensure trust, any party can verify the integrity of the finalized agreement
at any time.

1. **Viewing the Audit Log:** At the bottom of a finalized MOU, an immutable
   audit log displays the timeline of all signatures and the final sealing
   event.
2. **Blockchain TX Hash:** The Polygon Transaction Hash is clearly displayed
   alongside a **"POLYGON ANCHORED"** badge.
3. **Real-Time Verification:** Users can click **"Verify Cryptographic
   Integrity"**.
   - This triggers a call to `/api/mou/[id]/verify-chain`.
   - The backend queries the Polygon blockchain directly to fetch the anchored
     hash.
   - It compares the on-chain hash with the local database hash and visually
     confirms to the user if the document remains 100% untampered.

## 7. Collaboration & Chat Communication

MOU-Guru includes a real-time collaboration hub for all parties on an MOU.

### How Communication Works

1. **All parties on the MOU** can post messages in the **Collaboration Hub**
   (comment thread).
2. **Global chat**: Messages with no `recipient_party_ids` are visible to all
   parties.
3. **Private messages**: Messages with specific `recipient_party_ids` are only
   visible to sender + recipients.
4. **Clause-scoped comments**: Messages can be tagged to a specific clause
   (e.g., "Governing Law", "IP Directives").
5. **Threaded replies**: Any message can have replies, creating nested
   discussion threads.
6. **Real-time SSE broadcast**: New messages appear instantly for all connected
   viewers — no polling.
7. **Read receipts**: Messages show a check mark when read by all parties.
8. **Emoji reactions**: Parties can react to messages with 👍 ❤️ ✅ 🔥 💡 📝.
9. **@mentions**: Typing `@PartyName` auto-notifies the mentioned party.
10. **Typing indicators**: Parties see who's currently typing in real time.
11. **Status tracking**: Comments can be marked as `open`, `resolved`, or
    `dismissed`.

### Who Can Communicate With Whom

| User Role          | Can                             | Cannot                         |
| ------------------ | ------------------------------- | ------------------------------ |
| Tenant Admin       | Read/write all MOU chats        | —                              |
| Editor             | Read/write on active MOUs       | Write on finalized MOUs        |
| Viewer             | Read-only                       | Write new messages             |
| Signatory          | Read/write during signing phase | Write after MOU finalized      |
| Guest Collaborator | Read-only (Draft/Pending only)  | Write on Active/Finalized MOUs |

### Privacy & Data Isolation

- Comments are **tenant-scoped**: a user from Tenant A cannot see Tenant B's
  comments.
- Server-side filtering enforces privacy — no client-side trust.
- `author_party_id` is validated as a UUID matching a party on the MOU.
- Rate limiting prevents spam (10 messages/min per user per MOU).

### Security

- All chat messages pass through **PII sanitization** (emails, phones, IDs
  masked).
- Comments are logged in the `audit_logs` table for compliance.
- Deleted comments are soft-deleted (`is_deleted = true`, text replaced with
  `[deleted]`).
- Edits are tracked (`is_edited`, `edited_at`).

### Metrics & Engagement

The `mou_comments_metrics` and `user_comment_metrics` tables track:

- Message counts (per MOU, per user)
- Average response time between messages
- Unresolved questions count
- Thread depth distribution
- Most active clause discussion
- Engagement score per user

### 7. Blockchain Sealing & Finalization

Once every assigned party has signed every required binding clause, the MOU is
eligible for finalization.</oldString</arg_key> <arg_value>### Communication
Lifecycle

All parties on an MOU can communicate via the **Collaboration Hub** in real
time.

1. **Message Posting**: Users type in the collaboration panel, tag a clause, and
   send. Messages are filtered server-side based on party membership.
2. **Threading**: Any message can be replied to, creating nested threads.
3. **Reactions**: Emoji reactions (👍 ❤️ ✅ 🔥 💡 📝) provide quick engagement
   signals.
4. **@Mentions**: Typing `@PartyName` sends a notification to the named party.
5. **Typing Indicators**: Real-time "User is typing..." feedback via SSE
   presence.
6. **Read Receipts**: Each message tracks who has read it.
7. **Status Management**: Parties can mark comments as resolved or dismiss them.
8. **Search**: Full-text search across all comments within an MOU.
9. **PII Sanitization**: All messages are sanitized before storage (emails,
   phones, national IDs masked).
10. **Audit Trail**: Every comment create/edit/delete is logged to `audit_logs`.

### Who Communicates With Whom

| Role               | Can Read                | Can Write            |
| ------------------ | ----------------------- | -------------------- |
| Tenant Admin       | All MOU chats           | All MOU chats        |
| Editor             | Active MOUs             | Active MOUs          |
| Viewer             | Active MOUs (read-only) | —                    |
| Signatory          | Their assigned MOU      | During signing phase |
| Guest Collaborator | Draft MOUs only         | Draft MOUs only      |

### Privacy & Data Isolation

- **Tenant-scoped**: A user from Tenant A cannot see Tenant B's comments.
  Server-side filtering enforces this.
- **Party-scoped**: Comments are filtered by `recipient_party_ids` — private
  messages only reach intended recipients.
- **Rate limiting**: 10 messages/min per user per MOU prevents spam.
- **Soft delete**: Comments are never hard-deleted; replaced with `[deleted]`.
- **Edit tracking**: `is_edited` and `edited_at` fields maintain an edit
  history.
- **Read receipts**: `read_by` JSONB array tracks which users have seen each
  message.

### Real-Time Architecture

```
User A posts comment
      │
      ▼
  Backend (POST /api/mou/[id]/comments)
      ├── Validates tenant + party membership
      ├── Sanitizes PII
      ├── Persists to mou_comments (with read_by, mentions, reactions)
      ├── Logs to audit_logs
      └── Broadcasts via SSE (sign_sse + experience_sse)
                │
                ▼
      All connected browsers receive the event
                │
                ▼
      MouComments island auto-appends the new message
      (no full re-fetch needed)
```

### Multi-Language Translation (LibreTranslate)

For multi-party MOUs where parties speak different languages (e.g., English +
Swahili across Kenyan institutions), the translation service provides on-demand
translation using **[LibreTranslate](https://libretranslate.com/)** — an
open-source, self-hostable translation engine.

Architecture:

```
User clicks "Translate" on a comment
      │
      ▼
  POST /api/mou/[id]/translate { text, source_lang, target_lang }
      │
      ▼
  backend/services/translation.ts
      ├── If LIBRETRANSLATE_URL env var set → use self-hosted instance
      └── Otherwise → use public https://libretranslate.com/translate
                │
                ▼
  Returns translated_text to the MouComments island
  (rendered inline alongside original text)
```

Configuration:

- `LIBRETRANSLATE_URL` — optional self-hosted instance URL
- `LIBRETRANSLATE_API_KEY` — optional API key (Bearer auth)

If translation is unavailable, the original text is returned and the UI shows
"Translation unavailable."

## 8. e-Stamp PDF Download

Once an MOU is finalized (status `Active`), a green **"Download e-Stamped PDF"**
button appears.

1. The client-side `MOUDownloader` component renders a hidden, print-ready DOM
   element.
2. It includes the full MOU text and each party's actual **signature image**
   (drawn, typed, or uploaded).
3. At the bottom, a cryptographic **e-Stamp watermark block** is injected
   containing:
   - The `pqc_hash` (the exact hash anchored on the blockchain)
   - The Polygon transaction hash (for on-chain lookup)
   - The MOU ID and finalization timestamp
   - A verification URL (`https://mouguru.app/verify/{mouId}`)
4. `html2canvas` renders the element to a canvas, and `jsPDF` converts it to a
   downloadable PDF.
5. The PDF is physically printable and self-verifiable: anyone scanning the data
   in the footer can independently confirm the document's integrity against the
   blockchain.

## 9. Lifecycle Management & Notifications

Post-signature, MOU-Guru ensures obligations are met through automated lifecycle
tracking.

1. **In-App Notification Center:** A universal real-time bell (SSE-powered)
   alerts users to new invites, clause flags, signatures, and impending
   deadlines.
2. **Automated Reminders:** A background Cron job (every 6 hours) scans the
   database for approaching obligation due dates and creates scheduled
   reminders.
3. **Multi-Channel Dispatch:** Reminders are dispatched via Email (Resend), SMS
   (Africa's Talking), and In-App notifications. The scheduler respects per-user
   channel toggles and quiet hours from `notification_preferences`.
4. **Real-Time Push:** New in-app notifications are pushed to the browser via
   Server-Sent Events — no polling required.
5. **Retry Logic:** Failed reminders are retried up to 3 times before being
   marked as failed.
6. **Calendar Integration:** Users can export their MOU obligations and
   deadlines as `.ics` files or sync directly with Google Calendar to ensure
   they never miss a critical date.

## Why This Matters

This flow protects legal agreements while minimizing friction:

- **Zero Lost Users:** The contextual redirect flow guarantees external invitees
  never get lost during signup.
- **Progressive Consensus:** Clause-level flagging accelerates negotiations.
- **Tri-Mode E-Signatures:** Draw, type, or upload — all signatures produce the
  same cryptographic-quality Base64 PNG payload for consistent blockchain
  anchoring.
- **Trustless Verification:** Blockchain anchoring ensures that once an MOU is
  sealed, it cannot be silently altered.
- **Printable e-Stamp PDF:** The watermarked PDF download provides an offline,
  court-admissible record with embedded cryptographic proof.
- **Proactive Compliance:** Automated reminders with retry logic and quiet hours
  shift contract management from reactive to proactive.
