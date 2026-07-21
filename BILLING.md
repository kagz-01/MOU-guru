# MOU-Guru: Daraja M-Pesa Subscription Billing

## Overview

MOU-Guru uses the **Safaricom Daraja API** to process subscription upgrades via
M-Pesa. This allows B2B clients in Kenya to upgrade their workspaces from "Free"
to "Pro" or "Enterprise" seamlessly using an STK Push (Lipa na M-Pesa Online).

## Architecture & Data Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Safaricom
    participant Database

    User->>Frontend: Clicks "Upgrade to Pro" & Enters Phone
    Frontend->>Backend: POST /api/billing/subscribe
    Backend->>Safaricom: POST /mpesa/stkpush/v1/processrequest
    Safaricom-->>Backend: CheckoutRequestID
    Backend->>Database: INSERT pending transaction
    Backend-->>Frontend: 200 OK (Check Phone)
    Safaricom->>User: M-Pesa PIN Prompt
    User->>Safaricom: Enters PIN
    Safaricom->>Backend: POST /api/billing/mpesa-callback (Webhook)
    Backend->>Database: UPDATE transaction (Completed/Failed)
    Backend->>Database: UPDATE tenant tier to "Pro"
```

### Key Components

1. **`backend/services/daraja.ts`**
   - Handles OAuth token generation (`getAccessToken`).
   - Generates passwords using `BusinessShortCode + Passkey + Timestamp`.
   - Dispatches the `CustomerPayBillOnline` payload to the Safaricom API.

2. **`backend/routes/api/billing/subscribe.ts`**
   - The endpoint hit by the Preact Island.
   - Formats the phone number (e.g. `0712...` -> `254712...`).
   - Saves a `Pending` transaction to `billing_transactions` in the database.

3. **`backend/routes/api/billing/mpesa-callback.ts`**
   - The public-facing Webhook that Safaricom hits once the user inputs their
     PIN.
   - Validates the `ResultCode`.
   - If successful, retrieves the `MpesaReceiptNumber` and upgrades the tenant's
     `subscription_tier`.

4. **Database Migration (`008_billing.sql`)**
   - Adds the `billing_transactions` table to track every attempt, failure, and
     receipt.

## Pay-Per-Document Billing (Phase 4)

Beyond subscription tier upgrades, MOU-Guru now supports **per-MOU payment
gating** for pay-per-document workflows:

- **Tenant Billing Model:** `POST /api/settings/billing` allows tenants to set
  `billing_model` to `pay_per_document` or `subscription`.
- **Payment Route:** `POST /api/mou/[id]/pay` initiates a per-MOU payment via
  Daraja STK Push (199 KES for document finalization).
- **Finalization Gating (The Seal Blocker):** `POST /api/mou/[id]/finalize` rigorously enforces payment completion. If a tenant is on the `pay_per_document` tier and the MOU is unpaid, the cryptographic sealing process is hard-blocked and returns a `402 Payment Required` status, preventing the MOU from becoming active.
- **Payment Status Card:** The MOU detail page shows the latest payment status,
  receipt, and timestamp.
- **Execution UI Modal:** Payment modal in the MOU execution island allows users
  to initiate payment on-demand.

### Payment Flow

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Daraja
    participant Database

    User->>Frontend: Click "Pay Now" in MOU execution
    Frontend->>Backend: POST /api/mou/[id]/pay (party_id, amount, phone)
    Backend->>Daraja: Initiate STK Push (199 KES)
    Daraja-->>Backend: CheckoutRequestID
    Backend->>Database: INSERT mou_payments (Pending)
    Backend-->>Frontend: 201 OK (Check Phone)
    Daraja->>User: M-Pesa PIN Prompt
    User->>Daraja: Enters PIN
    Daraja->>Backend: POST /api/billing/mpesa-callback
    Backend->>Database: UPDATE mou_payments (Completed)
    Backend->>Frontend: Payment status refreshes
```

## Going Live

To transition from the Sandbox to Production:

1. Register a live Paybill/Till number with Safaricom.
2. Create a "Production" app on the Daraja portal.
3. Replace `DARAJA_CONSUMER_KEY` and `DARAJA_CONSUMER_SECRET` in `.env`.
4. Update `BASE_URL` in `daraja.ts` to `https://api.safaricom.co.ke`.
