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

4. **Billing Table (`schema.sql:611-627`)**
   - The `billing_transactions` table is defined inline in `schema.sql` (lines
     611–627) to track every attempt, failure, and receipt.

## Pay-Per-Document Billing (Token Wallet System)

Beyond subscription tier upgrades, MOU-Guru supports **per-MOU payment gating**
using a Token Wallet system:

- **1 Token = 100 KES.** Organizations purchase tokens in bulk (or one-off) to
  fund their wallet.
- **Tenant Wallet:** The `tenants` table contains a `wallet_balance` field, and
  all additions/deductions are recorded in an immutable `wallet_transactions`
  ledger table.
- **Top-up Route:** `POST /api/settings/wallet` allows users to purchase tokens.
- **Payment Route:** `POST /api/mou/[id]/pay` initiates a per-MOU payment.
  Instead of triggering a Daraja STK push per document, it deducts 1 Token
  directly from the tenant's wallet.
- **Finalization Gating (The Seal Blocker):** `POST /api/mou/[id]/finalize`
  rigorously enforces payment completion. If a tenant is on the
  `pay_per_document` tier and the MOU is unpaid, the cryptographic sealing
  process is hard-blocked and returns a `402 Payment Required` status.
- **Execution UI Modal:** The payment modal in the MOU execution hub prompts the
  user to "Finalize with Tokens." It shows the live token balance and calculates
  the token cost.

### Payment Flow (Wallet Deduction)

```mermaid
sequenceDiagram
    participant User
    participant Frontend
    participant Backend
    participant Database

    User->>Frontend: Click "Pay with Tokens" in MOU execution
    Frontend->>Backend: POST /api/mou/[id]/pay (amount: 100)
    Backend->>Database: SELECT wallet_balance FOR UPDATE
    Database-->>Backend: Current Balance (e.g., 5)
    Backend->>Database: UPDATE tenants SET wallet_balance = 4
    Backend->>Database: INSERT wallet_transactions (deduction, 1 Token)
    Backend->>Database: INSERT mou_payments (status: Completed)
    Backend-->>Frontend: 201 OK (New Balance: 4)
    Frontend->>User: Payment Successful, MOU Unlocked
```

## Wallet Top-Up via M-Pesa STK Push

Users can top up their token wallet from the **Settings > Wallet** page. The
top-up flow uses the same Daraja STK Push mechanism as subscription billing:

- **`wallet_topup_transactions`** table tracks top-up history (amount, status,
  M-Pesa receipt number).
- **UI:** `WalletIsland.tsx` displays the current wallet balance and provides
  the top-up interface.

### Top-Up Flow

```mermaid
sequenceDiagram
    participant User
    participant WalletIsland
    participant Backend
    participant Safaricom
    participant Database

    User->>WalletIsland: Enters amount & phone, clicks "Top Up"
    WalletIsland->>Backend: POST /api/settings/wallet/topup
    Backend->>Safaricom: POST /mpesa/stkpush/v1/processrequest
    Safaricom-->>Backend: CheckoutRequestID
    Backend->>Database: INSERT wallet_topup_transactions (Pending)
    Backend-->>WalletIsland: 200 OK (Check Phone)
    Safaricom->>User: M-Pesa PIN Prompt
    User->>Safaricom: Enters PIN
    Safaricom->>Backend: POST /api/billing/mpesa-callback (Webhook)
    Backend->>Database: UPDATE wallet_topup_transactions (Completed)
    Backend->>Database: UPDATE tenants SET wallet_balance = wallet_balance + tokens
    Backend->>Database: INSERT wallet_transactions (credit, tokens added)
```

## Going Live

To transition from the Sandbox to Production:

1. Register a live Paybill/Till number with Safaricom.
2. Create a "Production" app on the Daraja portal.
3. Replace `DARAJA_CONSUMER_KEY` and `DARAJA_CONSUMER_SECRET` in `.env`.
4. Update `BASE_URL` in `daraja.ts` to `https://api.safaricom.co.ke`.
