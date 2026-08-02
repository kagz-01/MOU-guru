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

## 2. Identity & KYC Verification (Anti-Fraud)

### Smile ID (Biometric & Document Verification)

- Purpose: high-trust verification of signatories using government-issued IDs
  and biometric liveness checks (Selfies).
- Endpoint used: `https://api.smileidentity.com/v1/verify` (sandbox and
  production modes supported).
- Implementation: `backend/services/identity.ts` -> `SmileIDAdapter`.
- Notes: Returns a comprehensive KYC profile, which is logged alongside the
  signature. Uses `SMILE_ID_PARTNER_ID` and `SMILE_ID_API_KEY`.

### Government Database KYC (IPRS & KRA PIN)

- Purpose: validation of Kenyan citizens and businesses without requiring full
  biometric onboarding.
- Implementation: `backend/services/identity.ts` -> `IPRSAdapter`, `KRAAdapter`.
- Notes: these run through the unified `/api/identity/verify` route, allowing
  tenants to configure the required level of KYC for their specific MOU.

## 3. Kenyan Billing / Payments API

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

## 4. Notifications API

### Unified Notification Dispatcher

- Purpose: route notifications across multiple channels (email, SMS, in-app).
- Implementation: `backend/services/notifications.ts` -> `dispatchNotification`.
- Flow:
  1. Caller provides channel list, payload (title, body, urgency), and optional
     contact info + user preferences.
  2. Dispatcher filters channels based on user preferences
     (`notification_preferences`).
  3. Checks quiet hours — suppresses non-critical notifications during quiet
     hours.
  4. Dispatches via all enabled channels in parallel (Promise.allSettled).
  5. Returns per-channel success/failure result.
- Notes: graceful degradation — a failed channel doesn't block others.

### Africa's Talking SMS

- Purpose: send SMS notifications for reminders, alerts, and tenant messages.
- Endpoint used: `https://api.africastalking.com/version1/messaging`
- Implementation: `backend/services/notifications.ts` -> `sendSMS`.
- Notes: normalizes phone numbers to Kenyan E.164 format. Includes retry logic
  via `withRetry` wrapper.

### Resend Email

- Purpose: email delivery for notifications and reminders.
- Endpoint used: `https://api.resend.com/emails`
- Implementation: `backend/services/notifications.ts` -> `sendEmail`.
- Notes: includes retry logic. Disabled when `RESEND_API_KEY` is not set.

### WhatsApp Business API (Meta)

- Purpose: delivery of interactive MOU invitations and real-time delivery status
  tracking (Sent, Delivered, Read, Failed).
- Endpoints used: `https://graph.facebook.com/v17.0/{PHONE_ID}/messages`
- Implementation:
  - `backend/services/delivery.ts` -> `WhatsAppBusinessAdapter`
  - `backend/routes/api/webhooks/whatsapp.ts` (Meta webhook receiver)
- Notes: Uses pre-approved templates (e.g., `mou_guru_invite_v1`). Requires a
  verified Meta Developer Account and Permanent Access Token.

### In-App Notifications (CockroachDB + SSE)

- Purpose: real-time in-app alerts stored in the database.
- Implementation:
  - `database/models/notification.ts` — CRUD model
  - `backend/routes/api/notifications/index.ts` — REST API (GET/PUT/DELETE)
  - `backend/routes/api/notifications/stream.ts` — SSE endpoint for real-time
    push
  - `backend/islands/NotificationBell.tsx` — Bell UI with SSE connection
- Notes: notifications are pushed to the browser via SSE immediately after
  creation. No polling required.

### Notification Preferences API

- Purpose: per-user notification settings (channel toggles, quiet hours,
  timezone).
- Implementation:
  - `database/models/notification_preference.ts` — CRUD model with upsert
  - `backend/routes/api/notifications/preferences.ts` — REST API (GET/POST)
  - `backend/routes/settings/notifications.tsx` — Settings UI
- Notes: preferences are read by the scheduler at dispatch time to respect
  channel toggles and quiet hours.

## 5. Analytics API

### KPI Real-Time Endpoint

- Purpose: provide current KPI snapshot for analytics dashboard auto-refresh.
- Endpoint: `GET /api/analytics/kpi`
- Implementation: `backend/routes/api/analytics/kpi.ts`
- Returns: `totalMOUs`, `activeMOUs`, `totalObligations`,
  `completedObligations`, `overdueObligations`, `completionRate`,
  `upcomingDeadlines`, `complianceScore`
- Notes: tenant-scoped via JWT. Polled every 60s by `AnalyticsRefreshIsland`.

### Activity Feed Endpoint

- Purpose: recent activity events for the live activity feed.
- Endpoint: `GET /api/analytics/activity`
- Implementation: `backend/routes/api/analytics/activity.ts`
- Returns: array of events from `audit_logs` with type, title, detail, timestamp
- Notes: falls back to recent MOU data if no audit logs exist.

## 6. Environment Variables

### Required for current features

- `DARAJA_CONSUMER_KEY`
- `DARAJA_CONSUMER_SECRET`
- `DARAJA_SHORTCODE`
- `DARAJA_PASSKEY`
- `APP_BASE` (used for Daraja callback URL)
- `AFRICAS_TALKING_API_KEY`
- `AFRICAS_TALKING_USERNAME`
- `RESEND_API_KEY`
- `WHATSAPP_BUSINESS_ACCESS_TOKEN`
- `WHATSAPP_BUSINESS_PHONE_NUMBER_ID`
- `SMILE_ID_PARTNER_ID`
- `SMILE_ID_API_KEY`

### Optional data enrichment variables

- `OPENDATA_API_BASE` (defaults to `https://opendata.go.ke/api/3/action`)
- `OPENCORPORATES_API_KEY`

## 7. Practical Notes

- The tenant credibility service is the current working open/free integration
  path: OpenStreetMap and tenant profile data.
- Kenya Open Data and OpenCorporates are wired into the service, but
  OpenCorporates needs an API key and Kenya Open Data may be unreachable in some
  environments.
- Daraja and Africa's Talking are the key Kenyan platform integrations for
  payments and SMS notifications.

## 8. Undocumented Internal Services

- `backend/services/oauth.ts` — OAuth service for third-party provider
  authentication flows.
- `backend/services/hybrid-ai.ts` — Hybrid AI service that routes requests
  between Gemini and local Ollama based on availability and load.
- `utils/circuit_breaker.ts` — Circuit breaker utility for graceful degradation
  on external API failures (wraps fetch calls with failure thresholds and
  automatic recovery).

## 9. Files to review

- `backend/services/credibility.ts`
- `backend/routes/api/billing/subscribe.ts`
- `backend/routes/api/billing/mpesa-callback.ts`
- `backend/services/daraja.ts`
- `backend/services/notifications.ts`
- `backend/services/delivery.ts`
- `backend/routes/api/notifications/index.ts`
- `backend/routes/api/notifications/stream.ts`
- `backend/routes/api/notifications/preferences.ts`
- `backend/routes/api/analytics/kpi.ts`
- `backend/routes/api/analytics/activity.ts`
- `database/models/notification.ts`
- `database/models/notification_preference.ts`
