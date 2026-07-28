# MOU-Guru Database Schema

This document explains the production-ready CockroachDB / PostgreSQL schema for
MOU-Guru. It is intended to complement `database/schema/schema.sql` and provide
a clean, human-readable overview of the database design, multi-tenant structure,
security model, and operational considerations.

## Overview

MOU-Guru uses a single logical database instance with strong multi-tenant
isolation. Each tenant (organization) is represented by a row in `tenants`, and
nearly every business entity carries a `tenant_id` reference.

Key design goals:

- tenant isolation at the data model layer
- role-based access control (RBAC)
- auditability and compliance tracking
- event-driven billing and payment workflows
- extendable AI / legal knowledge base support

## Core Tables

### `tenants`

- Primary entity for each customer organization.
- Fields:
  - `tenant_id` (UUID, PK)
  - `name`, `domain`, `organization_type`
  - `subscription_tier`: `free | pro | enterprise`
  - `billing_model`: `free | pay_per_document | subscription`
  - `wallet_balance`, `is_active`
  - `created_at`, `updated_at`
- Indexes:
  - `idx_tenants_domain`
  - `idx_tenants_is_active`
  - `idx_tenants_billing_model`

### `wallet_transactions`

- Ledger for all token deposits and deductions per tenant.
- Fields:
  - `transaction_id` (UUID, PK)
  - `tenant_id` (FK -> `tenants`)
  - `type`: `deposit | deduction`
  - `amount`, `description`, `created_at`
- Indexes:
  - `idx_wallet_tx_tenant_id`

### `app_users`

- Stores authenticated users with RBAC roles.
- Fields:
  - `user_id` (UUID, PK)
  - `email` (unique)
  - `full_name`
  - `password_hash`
  - `role`: `superadmin | admin | editor | viewer | signatory`
  - `tenant_id` (FK -> `tenants`)
  - `department_id` (FK -> `departments`)
  - `is_active`, `last_login`, timestamps
- Indexes:
  - `idx_app_users_email`
  - `idx_app_users_tenant_id`
  - `idx_app_users_department_id`
  - `idx_app_users_is_active`

### `departments`

- Tenant-scoped departments for organizing MOUs and access.
- Unique constraint on `(tenant_id, name)`.
- Indexes on `tenant_id` and `manager_id`.

### `mous`

- Central MOU entity.
- Fields:
  - `mou_id` (UUID, PK)
  - `reference_no` (unique)
  - `title`, `description`
  - `start_date`, `end_date`
  - `status`:
    `Draft | Pending Approval | Active | Expired | Terminated | Renewed`
  - `confidentiality_level`: `public | internal | confidential | secret`
  - `tenant_id`, `owning_department_id`, `created_by`
  - `binding_metadata`, `pqc_hash`, `blockchain_tx_hash`
  - `is_finalized`, `finalized_at`
  - `content_html`, `source_template_id`, `edit_locked`, `jurisdiction`,
    `compliance_notes`
- Indexes support tenant queries, status filters, owner lookup, finalization
  state, and reference numbers.

### `parties` / `contacts` / `mou_parties`

- `parties` tracks organizations and individuals that are party actors.
- `contacts` store party contact details.
- `mou_parties` links MOU parties and retains signature, approval, and
  verification metadata.
- Important multi-tenant relationship: `party_id` and `tenant_id` are not
  directly enforced by a single FK, but application code scopes queries by
  `tenant_id`.

### `obligations`, `milestones`, `reminders`

- Supports Phase 3 AI obligation extraction and operational tracking.
- Each obligation references `mou_id` and `responsible_party_id`.
- Milestones optionally map to obligations and responsible parties.
- Reminders are scheduled notifications for obligation-related actions.

## Security and Compliance Tables

### `audit_logs`

- Immutable audit records for actions like create/update/delete.
- Stores `old_values`, `new_values`, IP, user agent, payload hash chain.
- Indexed by `mou_id`, `user_id`, `action`, `entity_type`, `created_at`.

### `user_sessions`

- Stores explicit session records and expiration metadata.
- Useful for session invalidation, active session enumeration, and security
  monitoring.

### `mou_comments`

- Collaboration comments tied to an MOU.
- Supports hierarchical threads and clause references.

### `notifications`

- In-app user notifications.
- Fields:
  - `notification_id` (UUID, PK)
  - `user_id` (FK -> `app_users`)
  - `title`, `body`
  - `type`: `info | warning | critical | success`
  - `entity_type`: `mou | obligation | milestone` (for smart routing)
  - `entity_id` (UUID, nullable)
  - `is_read` (boolean, default false)
  - `created_at`
- Indexed for unread/read filtering and fast user feed retrieval.

### `notification_preferences`

- Per-user notification settings (channel toggles, quiet hours, timezone).
- Fields:
  - `user_id` (UUID, PK, FK -> `app_users`)
  - `email_enabled` (boolean, default true)
  - `sms_enabled` (boolean, default true)
  - `whatsapp_enabled` (boolean, default false)
  - `in_app_enabled` (boolean, default true)
  - `quiet_hours_start` (TIME, default '22:00')
  - `quiet_hours_end` (TIME, default '07:00')
  - `timezone` (VARCHAR, default 'Africa/Nairobi')
  - `reminder_days_before` (INT, default 14)
  - `calendar_sync` (boolean, default false)
  - `created_at`, `updated_at`
- The scheduler reads these preferences to respect channel toggles and quiet
  hours before dispatching notifications.

### `audit_logs`, `mou_comments`, `notifications`, `user_sessions`

- Are all tenant-scoped indirectly through `user_id` or `mou_id`.
- The application enforces tenant scoping by resolving user/tenant context
  before these objects are accessed.

## Billing and Payments

### `mou_payments`

- Tracks pay-per-document and premium feature payments.
- Current production schema uses:
  - `payment_id`, `mou_id`, `party_id`, `tenant_id`
  - `amount`, `phone_number`, `checkout_request_id`
  - `mpesa_receipt_number`, `status`, `payment_type`, `metadata`
- Important: this table is used by Daraja STK Push flows and callback
  reconciliation.

### `billing_transactions`

- Tracks subscription and top-up flows at the tenant level.
- Includes `checkout_request_id`, `merchant_request_id`, `phone_number`,
  `amount`, `target_tier`, and status.

### `wallet_topup_transactions`

- Tracks M-Pesa wallet top-up transactions.
- Links to `tenants` via `tenant_id`.
- Fields:
  - `id` (UUID, PK)
  - `tenant_id` (FK -> `tenants`)
  - `checkout_request_id` (unique) — Safaricom STK Push checkout ID
  - `merchant_request_id` — Safaricom merchant request ID
  - `phone_number` — M-Pesa phone number used
  - `amount` — tokens to be credited
  - `status`: `pending | completed | failed`
  - `mpesa_receipt_number` — Safaricom receipt on success
  - `result_desc`, `created_at`, `completed_at`
- Indexes:
  - `idx_wallet_topup_tenant_id`
  - `idx_wallet_topup_checkout`

## AI & Legal Knowledge Support

### `legal_statutes`

- Legal knowledge base for RAG search, legal context extraction, and clause
  matching.
- Indexed for jurisdiction, act title, and full-text search.
- Triggers are used to maintain search vectors and update timestamps.

### `experience_states`

- Stores computed AI experience state for MOUs.
- Enables offline retrieval of AI profile data without re-running synthesis on
  every request.

### `clause_embeddings`

- Stores anonymized, successful MOU clauses with vector embeddings.
- Used for Retrieval-Augmented Generation (RAG) during draft generation.
- Fields: `embedding_id`, `mou_category`, `clause_text`, `vector_embedding`
  (pgvector), `approval_score`.

### `ai_feedback_logs`

- Human-in-the-loop telemetry to track AI performance.
- Fields: `log_id`, `mou_id`, `generated_text`, `final_text`,
  `similarity_score`, `accepted`.
- Provides data for automated clause scoring and periodic model fine-tuning.

## Operational & Feature Tables

### `templates`

- Stores user-owned and tenant-shared document templates.
- Supports private/public/workspace visibility and fork tracking.

### `mou_versions`

- Stores saved version snapshots of MOU content.
- Useful for version history and rollback.

### `clause_flags`

- Tracks flagged clauses for review and audit.

### `mou_invites`

- Tracks invitation links issued for external parties.
- Supports channels like WhatsApp, SMS, email, in-app.
- Allows invite status tracking and delivery metadata.

### `verification_records`

- Tracks identity verification attempts for parties.
- Supports multiple providers, methods, retry counts, and statuses.

### `mou_stamps`

- Stores e-stamp compliance metadata for MOUs.
- Includes KRA duty amount, compliance notes, and status.

### `tenant_settings`

- Key-value configuration store per tenant.
- Fields: `setting_id` (UUID, PK), `tenant_id` (FK → tenants), `category`
  (VARCHAR), `key` (VARCHAR), `value` (JSONB), `updated_at`.
- Unique constraint on `(tenant_id, category, key)`.
- Stores compliance settings (KYC toggles, e-stamp, blockchain, legal defaults)
  and integration settings (AI provider, feature toggles).

## Security Hardening Notes (v2026-07-29)

All 40 architecture audit issues resolved. Database-level changes supporting
fixes:

| Fix                                         | Schema Change                                                                                     |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Cross-tenant isolation on `getAllParties()` | Queries now join through `mou_parties → mous` with explicit `tenant_id` filter                    |
| Settings persistence                        | New `tenant_settings` table with unique `(tenant_id, category, key)` constraint                   |
| Amendment review workflow                   | Added `reviewed_by`, `reviewed_at`, `review_comments` columns to `amendments`                     |
| Stamp verification                          | `mou_stamps` table with `stamp_status`, `stamp_reference`, `stamp_requirements` columns on `mous` |
| Token blacklist (in-memory)                 | No schema change; `auth.ts` maintains Map with TTL                                                |
| Deactivated user session invalidation       | Token blacklist + `app_users.is_active` checked in middleware                                     |

## Production Readiness Notes

### No duplicate canonical definitions

- `database/schema/schema.sql` is now cleaned of duplicate table definitions.
- The schema uses `CREATE TABLE IF NOT EXISTS` and `ADD COLUMN IF NOT EXISTS`
  for migration safety.

### Schema stability

- Foreign keys enforce tenant-owned entities where applicable.
- `ON DELETE CASCADE` is used for tenant/parent cleanup where losing parent
  ownership should remove child objects.
- `ON DELETE SET NULL` is used for optional associations like manager
  references.

### Data isolation

- Tenant isolation is enforced through row-level scoping in query code.
- JWT middleware injects `tenant_id` into request state.
- Most read/write functions require explicit `tenant_id` or `mou_id` scoped
  filters.

### Indexing

- All high-cardinality lookup columns are indexed.
- Common dashboard/filter fields are indexed for tenant views.
- Full-text search uses GIN indexes on `legal_statutes.search_vector`.

### Migration hygiene

- The schema file now contains safe `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`
  migration blocks.
- Duplicate migration fragments have been removed to keep the file
  deterministic.

## Where to find the source

- Canonical schema: `database/schema/schema.sql`
- Connection and migration bootstrap: `database/bootstrap.ts`
- DB model types and queries: `database/models/*.ts`
- Notification models: `database/models/notification.ts`,
  `database/models/notification_preference.ts`, `database/models/reminder.ts`

## Recommended next step

- Add a second document or section listing the exact migration version files and
  their purpose, once the project adopts a dedicated migration folder.
- For now, the canonical schema file acts as the single source of truth.
