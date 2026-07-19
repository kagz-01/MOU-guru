# MOU-Guru External API Integrations

This document summarizes the external APIs and services currently used by
MOU-Guru, with a focus on open/free public data and the Kenyan
payments/notifications integrations.

## 1. Open Data and Credibility APIs

### OpenStreetMap Nominatim

- Purpose: address validation for tenant credibility scoring.
- Endpoint used:
  `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ke&q=...`
- Implementation: `backend/services/credibility.ts` ->
  `validateAddressWithOpenStreetMap`.
- Notes: this is a free public geocoding endpoint. It resolves physical
  addresses and returns `display_name` for verification.

### Kenya Open Data Portal

- Purpose: search publicly available Kenyan datasets for tenant or sector
  relevance.
- Endpoint used:
  `https://opendata.go.ke/api/3/action/package_search?q=...&rows=3`
- Implementation: `backend/services/credibility.ts` -> `searchKenyaOpenData`.
- Notes: the portal is included in the service logic, but the current runtime
  environment has shown connectivity issues to `opendata.go.ke`. The lookup is
  optional and gracefully falls back when unavailable.

### OpenCorporates

- Purpose: optional corporate record matching for Kenyan entities.
- Endpoint used:
  `https://api.opencorporates.com/v0.4/companies/search?q=...&jurisdiction_code=ke&per_page=3`
- Implementation: `backend/services/open_government.ts` ->
  `searchOpenCorporates`.
- Notes: this integration is available when `OPENCORPORATES_API_KEY` is
  provided. Without a key, the service skips OpenCorporates lookups.

### Shared Open Government Data Service

- Purpose: centralize open-data lookups, timeouts, and source availability
  checks.
- Implementation: `backend/services/open_government.ts`.
- Notes: this file now contains shared logic for OpenStreetMap, Kenya Open Data,
  and OpenCorporates lookups used by credibility summaries.

### Partner Credibility API

- Purpose: tenant-scoped partner verification and credibility scoring.
- Endpoint used: `/api/credibility/partner?party_id=...`
- Implementation:
  - `backend/routes/api/credibility/partner.ts`
  - `backend/services/credibility.ts` -> `buildPartnerCredibilitySummary`
  - `database/models/party.ts` -> `getPartyByIdForTenant`
- Notes: the route validates the authenticated tenant via JWT and only returns
  credibility data for partners owned by that tenant.

### Partner Settings UI

- Purpose: manage registered partner entities and surface credibility readiness.
- Implementation: `backend/routes/settings/partners.tsx`,
  `backend/routes/parties.tsx`, `backend/islands/PartnerCredibility.tsx`.
- Notes: the partner settings page is now available for tenant admins, with
  inline partner directory and credibility summary tooling.

## 2. Kenyan Billing / Payments API

### Safaricom Daraja (M-Pesa STK Push)

- Purpose: process tenant subscription upgrades with M-Pesa.
- Implementation:
  - `backend/services/daraja.ts`
  - `backend/routes/api/billing/subscribe.ts`
  - `backend/routes/api/billing/mpesa-callback.ts`
- Key flow:
  1. Frontend sends `POST /api/billing/subscribe` with `phone` and `tier`.
  2. Backend calls Daraja OAuth to obtain access token.
  3. Backend sends `POST /mpesa/stkpush/v1/processrequest` to Safaricom Sandbox.
  4. Safaricom sends a webhook to `/api/billing/mpesa-callback` after PIN entry.
  5. The tenant subscription is upgraded in the database when the callback
     succeeds.
- Notes: the service uses the sandbox Daraja base URL by default. For
  production, the base URL should switch to `https://api.safaricom.co.ke`.

## 3. Notifications API

### Africa's Talking SMS

- Purpose: send SMS notifications for reminders, alerts, and tenant messages.
- Endpoint used: `https://api.africastalking.com/version1/messaging`
- Implementation: `backend/services/notifications.ts` -> `sendSMS`.
- Notes: the service normalizes phone numbers to Kenyan E.164 format and sends
  the SMS payload using a username + API key.

### Resend Email

- Purpose: optional email delivery for notifications.
- Endpoint used: `https://api.resend.com/emails`
- Implementation: `backend/services/notifications.ts` -> `sendEmail`.
- Notes: this is an additional channel used by the notification dispatcher. It
  is optional and disabled when `RESEND_API_KEY` is not set.

## 4. Environment Variables

### Required for current features

- `DARAJA_CONSUMER_KEY`
- `DARAJA_CONSUMER_SECRET`
- `DARAJA_SHORTCODE`
- `DARAJA_PASSKEY`
- `APP_BASE` (used for Daraja callback URL)
- `AFRICAS_TALKING_API_KEY`
- `AFRICAS_TALKING_USERNAME`
- `RESEND_API_KEY`

### Optional data enrichment variables

- `OPENDATA_API_BASE` (defaults to `https://opendata.go.ke/api/3/action`)
- `OPENCORPORATES_API_KEY`

## 5. Practical Notes

- The tenant credibility service is the current working open/free integration
  path: OpenStreetMap and tenant profile data.
- Kenya Open Data and OpenCorporates are wired into the service, but
  OpenCorporates needs an API key and Kenya Open Data may be unreachable in some
  environments.
- Daraja and Africa's Talking are the key Kenyan platform integrations for
  payments and SMS notifications.

## 6. Files to review

- `backend/services/credibility.ts`
- `backend/routes/api/billing/subscribe.ts`
- `backend/routes/api/billing/mpesa-callback.ts`
- `backend/services/daraja.ts`
- `backend/services/notifications.ts`
