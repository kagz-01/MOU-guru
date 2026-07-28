# Production Readiness Gap Plan for MOU-Guru

## Executive Summary

The core MOU execution flow is now working end to end, and the current
integration and smoke tests are passing. The next step is not a brand-new
feature launch; it is a production hardening phase focused on security,
reliability, operations, compliance, and deployment readiness.

### Verified current status

- The identity verification flow and finalize flow are passing in
  [tests/integration/test_identity_flow.ts](tests/integration/test_identity_flow.ts).
- The broader smoke suite is passing in
  [tests/integration/smoke_test.ts](tests/integration/smoke_test.ts).

That means the product foundation is functional. The remaining work is to make
it safe, observable, and production-ready.

---

## 1. Gaps to Close Before Production

### A. Security and authentication hardening

**Current gap:** the app still relies on permissive defaults and lacks common
production protections.

What needs to be done:

- Fail fast if required secrets are missing in production.
- Remove or disable default passwords and weak secret fallbacks.
- Add rate limiting on auth and sensitive endpoints.
- Add security headers and basic CSRF protections.
- Review all admin and tenant-scoped routes for authorization consistency.

Relevant areas:

- [utils/auth.ts](utils/auth.ts)
- [backend/routes/api/health.ts](backend/routes/api/health.ts)
- all tenant/admin API routes

### B. Configuration and environment validation

**Current gap:** startup depends on environment values that are not fully
validated.

What needs to be done:

- Introduce a startup config validator for required production variables.
- Make DB, JWT, payment, and notification integrations fail clearly and early.
- Split local/dev defaults from production defaults.

Relevant files:

- [.env.example](.env.example)
- [main.ts](main.ts)
- [database/connection.ts](database/connection.ts)

### C. Observability and operations

**Current gap:** the health endpoint exists, but there is no mature production
monitoring layer.

What needs to be done:

- Add structured logging with request IDs and correlation IDs.
- Add metrics for auth failures, verification failures, finalize success,
  payment failures, and invite delivery failures.
- Add tracing and alerting hooks for critical endpoints.
- Expose a stronger readiness/liveness model for deployment platforms.

Relevant files:

- [backend/routes/api/health.ts](backend/routes/api/health.ts)
- [utils/logger.ts](utils/logger.ts)

### D. Data protection and compliance

**Current gap:** the platform has legal and trust features documented, but
production compliance controls still need to be formalized.

What needs to be done:

- Define retention policies for verification records, invites, audit logs, and
  signed states.
- Add consent capture and auditability for identity verification.
- Ensure sensitive PII is minimised and encrypted where appropriate.
- Document backup and restore procedures.

Relevant docs:

- [KENYA_MARKET_IMPLEMENTATION_PLAN.md](KENYA_MARKET_IMPLEMENTATION_PLAN.md)
- [LEGAL-FACTOR.md](LEGAL-FACTOR.md)

### E. Payment and billing hardening

**Current gap:** billing flows are documented, but production-grade webhook
validation and idempotency are not yet fully hardened.

What needs to be done:

- Validate Daraja callbacks cryptographically and against known signatures.
- Make payment webhooks idempotent and replay-safe.
- Store payment state transitions explicitly and expose them to operations.
- Add reconciliation reporting for failed or duplicate payment events.

Relevant files:

- [backend/routes/api/billing/subscribe.ts](backend/routes/api/billing/subscribe.ts)
- [backend/routes/api/billing/mpesa-callback.ts](backend/routes/api/billing/mpesa-callback.ts)
- [backend/routes/api/mou/[id]/pay.ts](backend/routes/api/mou/[id]/pay.ts)

### F. Notification and delivery resilience

**Status:** Core delivery layer is functional and wired to the scheduler.

What has been done:

- Scheduler now dispatches via the real `dispatchNotification` function (Resend
  email, Africa's Talking SMS, in-app DB) instead of stubs.
- User notification preferences are persisted in `notification_preferences` and
  respected at dispatch time (channel toggles, quiet hours, timezone).
- Real-time push via SSE replaces 60s polling in the NotificationBell.
- In-app notifications are created in CockroachDB and pushed via SSE.
- Schema-model alignment fixed (`user_id` column, contact model fields).

Remaining work:

- Add delivery receipt reconciliation for SMS/WhatsApp (confirm delivery
  status).
- Add dead-letter queue for permanently failed notifications.
- Add notification batching for high-volume periods.
- Per-user (not per-tenant) quiet hours — currently uses the tenant admin's
  preferences as a default for all notifications to that tenant.

### G. Test coverage and CI/CD

**Current gap:** the core flows are tested, but the platform needs stronger
release automation.

What needs to be done:

- Add CI workflow for lint, tests, type checks, and migration validation.
- Add deployment smoke tests for health and key APIs.
- Introduce a staging environment and rollback plan.

Relevant files:

- [deno.json](deno.json)
- [tests/integration](tests/integration)

### H. Product polish and readiness UX

**Current gap:** the main flows work, but launch quality needs better edge-case
handling.

What needs to be done:

- Add better error states for verification, signature, payment, and finalize
  failures.
- Improve empty states, loading states, and user guidance for multi-step flows.
- Strengthen confirmation dialogs and access control messaging.

Relevant islands and routes:

- [backend/islands/MOUExecution.tsx](backend/islands/MOUExecution.tsx)
- [backend/islands/PartnerCredibility.tsx](backend/islands/PartnerCredibility.tsx)

---

## 2. Recommended Delivery Plan

### Phase 0 — Foundation hardening (1–2 days)

1. Add startup config validation.
2. Fail fast on missing production secrets.
3. Add request logging and standardized error responses.

### Phase 1 — Security hardening (2–3 days)

1. Add rate limiting to login, verification, and billing routes.
2. Add security headers and CSRF protection.
3. Review tenant and admin authorization around all write paths.

### Phase 2 — Reliability and observability (3–4 days)

1. Add structured logs and correlation IDs.
2. Add metrics and alerting for critical flows.
3. Expand the health endpoint to include dependency checks and version metadata.

### Phase 3 — Compliance and data handling (3–4 days)

1. Capture consent in identity verification flow.
2. Define retention and deletion policies for verification data.
3. Document backup and recovery process.

### Phase 4 — Payments and integrations (3–5 days)

1. Harden Daraja callback validation.
2. Add webhook replay protection and idempotency.
3. Add retries and delivery tracking for SMS/WhatsApp.

### Phase 5 — Release readiness (2–3 days)

1. Add CI/CD pipeline.
2. Add staging deployment smoke tests.
3. Prepare rollback and runbook documentation.

---

## 3. Highest-Priority Next Tasks

If we want to move toward production quickly, these should be implemented first:

1. Environment validation and fail-fast startup checks.
2. Security headers + rate limiting + stronger auth checks.
3. Structured logging and health/metrics improvements.
4. Payment callback idempotency and validation.
5. Verification consent and compliance metadata.
6. CI/CD pipeline and deployment smoke tests.

---

## 4. Suggested Order of Implementation

Start with the work that reduces operational risk the most:

1. Security and config hardening.
2. Observability and logging.
3. Payment reliability.
4. Compliance and consent handling.
5. Release automation and deployment playbooks.

This sequence gives the highest return early and makes the platform safer to
deploy in a real production environment.
