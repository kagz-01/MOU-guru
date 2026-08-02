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

### `signatories`

- Tracks sequential signing workflow for MOUs.
- Fields:
  - `signatory_id` (UUID, PK)
  - `mou_id` (FK → `mous`)
  - `contact_id` (FK → `contacts`)
  - `signature_order` (INT — sequential signing order)
  - `status`: `Pending | Signed | Rejected | Declined`
  - `signed_at` (TIMESTAMP)
  - `signature_hash` (VARCHAR — cryptographic signature)
  - `signature_image_url` (VARCHAR)
  - `rejection_reason` (TEXT)
  - `created_at`, `updated_at`
- Indexes:
  - `idx_signatories_mou_id`
  - `idx_signatories_contact_id`
  - `idx_signatories_status`
  - `idx_signatories_signature_order`

### `attachments`

- Stores file attachments linked to MOUs (documents, images, etc.).
- Fields:
  - `attachment_id` (UUID, PK)
  - `mou_id` (FK → `mous`)
  - `file_name` (VARCHAR)
  - `file_type` (VARCHAR)
  - `file_size_bytes` (INT)
  - `file_path` (VARCHAR)
  - `s3_key` (VARCHAR — cloud storage key)
  - `document_hash` (VARCHAR — integrity verification)
  - `upload_by_user_id` (FK → `app_users`)
  - `is_primary` (BOOLEAN)
  - `created_at`, `updated_at`
- Indexes:
  - `idx_attachments_mou_id`
  - `idx_attachments_file_type`
  - `idx_attachments_is_primary`

### `amendments`

- Tracks amendments and version-controlled changes to MOUs.
- Fields:
  - `amendment_id` (UUID, PK)
  - `mou_id` (FK → `mous`)
  - `amendment_no` (INT — sequential, unique per mou)
  - `title` (VARCHAR)
  - `description` (TEXT)
  - `effective_date` (DATE)
  - `proposed_by` (FK → `app_users`)
  - `status`: `Draft | Proposed | Accepted | Rejected`
  - `changes_json` (JSONB — structured diff)
  - `reviewed_by` (FK → `app_users`, nullable)
  - `reviewed_at` (TIMESTAMP, nullable)
  - `review_comments` (TEXT, nullable)
  - `created_at`, `updated_at`
- Unique constraint: `(mou_id, amendment_no)`
- Indexes:
  - `idx_amendments_mou_id`
  - `idx_amendments_status`

### `obligations`, `milestones`, `reminders`

- Supports Phase 3 AI obligation extraction and operational tracking.
- Each obligation references `mou_id` and `responsible_party_id`.
- Milestones optionally map to obligations and responsible parties.
- Reminders are scheduled notifications for obligation-related actions.

### `dispute_simulations`

- Stores AI-powered dispute simulation and what-if scenarios.
- Fields:
  - `simulation_id` (UUID, PK)
  - `mou_id` (FK → `mous`)
  - `created_by` (FK → `app_users`)
  - `scenario_title` (VARCHAR)
  - `scenario_description` (TEXT)
  - `breach_party_id` (FK → `parties`, nullable)
  - `breach_scenario` (VARCHAR)
  - `ai_analysis` (TEXT)
  - `legal_risk_level`: `low | medium | high | critical`
  - `recommended_remedies` (TEXT)
  - `estimated_impact_text` (TEXT)
  - `estimated_impact_financial` (DECIMAL)
  - `created_at`, `updated_at`
- Indexes:
  - `idx_dispute_simulations_mou_id`
  - `idx_dispute_simulations_created_by`
  - `idx_dispute_simulations_legal_risk_level`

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

- Collaboration comments tied to an MOU with full real-time chat support.
- Enhanced columns (migration 010):
  - `comment_id` (UUID, PK)
  - `mou_id` (FK → `mous`)
  - `user_id` (FK → `app_users`)
  - `author_party_id` (UUID, FK to party — server-validated)
  - `parent_comment_id` (UUID, FK → self for threaded replies)
  - `recipient_party_ids` (UUID[], null = global chat)
  - `clause_reference` (VARCHAR — logical clause name like "governing_law")
  - `clause_anchor` (TEXT — XPath/position anchor)
  - `comment_text` (TEXT — sanitized via PII filter)
  - `status` (VARCHAR — `open`, `resolved`, `dismissed`)
  - `is_edited` (BOOLEAN)
  - `is_deleted` (BOOLEAN — soft delete)
  - `edited_at` (TIMESTAMP)
  - `read_by` (UUID[] — read receipts)
  - `mentioned_user_ids` (UUID[] — @mentions)
  - `mentioned_party_ids` (UUID[] — @mentions)
  - `created_at`, `updated_at`
- Indexes:
  - `idx_mou_comments_mou_id` (tenant-scoped queries)
  - `idx_mou_comments_mou_created` (mou + created_at DESC for ordering)
  - `idx_mou_comments_parent` (threaded replies)
  - `idx_mou_comments_recipients` (GIN index on recipient_party_ids)
  - `idx_mou_comments_status` (filter by status)
  - `idx_mou_comments_text_search` (GIN full-text search)

### `comment_reactions`

- Emoji reactions on comments (👍 ❤️ ✅ 🔥 💡 📝 etc.).
- Fields:
  - `reaction_id` (UUID, PK)
  - `comment_id` (FK → `mou_comments`)
  - `user_id` (FK → `app_users`)
  - `emoji` (VARCHAR)
  - `created_at`
- UNIQUE (`comment_id`, `user_id`, `emoji`) — one reaction per user per emoji.

### `comment_attachments`

- Links `mou_comments` to `attachments` for file uploads in chat.
- Composite PK: (`comment_id`, `attachment_id`).

### `mou_comments_metrics`

- Aggregate engagement stats per MOU.
- Fields:
  - `mou_id` (UUID, PK, FK → `mous`)
  - `total_messages` (INT)
  - `total_threads` (INT)
  - `unresolved_count` (INT)
  - `last_message_at` (TIMESTAMP)
  - `last_message_by` (UUID)
  - `most_active_clause` (VARCHAR)
  - `party_response_times` (JSONB)
  - `average_thread_depth` (DECIMAL)
  - `updated_at`
- Auto-updated by PostgreSQL trigger on `mou_comments` insert.

### `user_comment_metrics`

- Per-user engagement stats.
- Composite PK: (`user_id`, `tenant_id`).
- Fields: `messages_sent`, `messages_received`, `unresolved_questions_count`,
  `avg_response_time_seconds`, `engagement_score`, `last_active_at`.

### `mou_presence`

- Online/typing status per user per MOU.
- Fields: `mou_id`, `user_id`, `last_seen_at`, `is_typing`, `typing_at`.
- Composite PK: (`mou_id`, `user_id`).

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
- Fields:
  - `mou_id` (UUID, PK, FK → `mous`)
  - `profile_json` (JSONB — serialized AI experience profile)
  - `last_updated` (TIMESTAMP)
- Indexes:
  - `idx_experience_states_mou_id`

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
- Fields:
  - `version_id` (UUID, PK)
  - `mou_id` (FK → `mous`)
  - `content_html` (TEXT — full MOU HTML snapshot)
  - `version_label` (VARCHAR)
  - `saved_by` (FK → `app_users`)
  - `created_at` (TIMESTAMP)
- Indexes:
  - `idx_mou_versions_mou_id`
  - `idx_mou_versions_created_at` — `(mou_id, created_at DESC)`

### `clause_flags`

- Tracks flagged clauses for review and audit.
- Fields:
  - `flag_id` (UUID, PK)
  - `mou_id` (FK → `mous`)
  - `flagged_by` (FK → `app_users`)
  - `clause_ref` (VARCHAR)
  - `clause_snippet` (TEXT)
  - `reason` (TEXT)
  - `status`: `open | resolved | withdrawn`
  - `ai_suggestion` (TEXT)
  - `created_at`, `updated_at`
- Indexes:
  - `idx_clause_flags_mou_id`
  - `idx_clause_flags_status`

### `template_uploads`

- Tracks uploaded template files and their parsed content.
- Fields:
  - `upload_id` (UUID, PK)
  - `owner_id` (FK → `app_users`)
  - `tenant_id` (FK → `tenants`, nullable)
  - `file_name` (TEXT)
  - `storage_url` (TEXT)
  - `mime_type` (TEXT)
  - `file_size` (BIGINT)
  - `parsed_text` (TEXT — extracted text content)
  - `normalized_json` (JSONB — structured parsed output)
  - `ai_used` (BOOLEAN)
  - `ai_error` (TEXT)
  - `source_template_id` (FK → `templates`, nullable)
  - `created_at`, `updated_at`
- Indexes:
  - `idx_template_uploads_owner_id`
  - `idx_template_uploads_tenant_id`
  - `idx_template_uploads_source_template_id`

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

### `mou_analytics`

- Precomputed analytics and reporting data per MOU.
- Fields:
  - `analytics_id` (UUID, PK)
  - `mou_id` (FK → `mous`, unique)
  - `total_obligations` (INT)
  - `completed_obligations` (INT)
  - `overdue_obligations` (INT)
  - `completion_percentage` (DECIMAL)
  - `avg_signatory_response_time_hours` (INT)
  - `total_amendments` (INT)
  - `last_activity_date` (TIMESTAMP)
  - `calculated_at` (TIMESTAMP)
- Indexes:
  - `idx_mou_analytics_mou_id`

### `system_settings`

- Global system-wide configuration (not tenant-scoped).
- Fields:
  - `setting_id` (UUID, PK)
  - `setting_key` (VARCHAR, unique)
  - `setting_value` (TEXT)
  - `description` (VARCHAR)
  - `setting_type`: `string | boolean | integer | json`
  - `updated_at` (TIMESTAMP)
- Indexes:
  - `idx_system_settings_setting_key`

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

### Chat Communication Hardening (v2026-07-29)

Database-level changes supporting the real-time chat layer:

| Fix                                           | Schema Change                                                                                                       |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `author_party_id` type mismatch (was INTEGER) | Migration `010_enhance_comments.sql` alters column to UUID; aligns with `parties.party_id`                          |
| Cross-tenant comment leaks                    | Privacy filter moved server-side; `recipient_party_ids` switched from JSONB to UUID[] with GIN index                |
| Server-authoritative party_id                 | `author_party_id` derived from JWT + `mou_parties` lookup — never from client                                       |
| Read receipts                                 | New `read_by UUID[]` column on `mou_comments`                                                                       |
| @mentions support                             | New `mentioned_user_ids` and `mentioned_party_ids` UUID[] columns                                                   |
| Soft delete                                   | New `is_deleted BOOLEAN` + `edited_at TIMESTAMP` columns                                                            |
| Edit tracking                                 | New `is_edited BOOLEAN` column                                                                                      |
| Status filter                                 | New `clause_anchor TEXT` and `status` columns                                                                       |
| Comment reactions                             | New `comment_reactions` table with UNIQUE `(comment_id, user_id, emoji)`                                            |
| Comment attachments                           | New `comment_attachments` linking table                                                                             |
| Engagement metrics                            | New `mou_comments_metrics` and `user_comment_metrics` tables; PostgreSQL trigger auto-updates MOU metrics on insert |
| Online presence                               | New `mou_presence` table                                                                                            |
| Full-text search                              | GIN index on `to_tsvector('english', comment_text)` for `searchComments()`                                          |
| Rate limiting                                 | No schema change; in-memory `_rateLimits` Map keyed by `mou_id:user_id` with 60s window and 10 msg cap              |
| Audit logging                                 | Every comment create/edit/delete writes to `audit_logs` with `action='comment_*'`                                   |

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

## Migration-Created Tables

The following tables are **not defined in `schema.sql`** but are created via
database migration files. They are documented here for reference:

- **`mou_stamps`** — Stores e-stamp compliance metadata for MOUs. Includes KRA
  duty amount, compliance notes, and status. Created via migration; the
  `mou_stamps_updated_at` trigger is applied in `schema.sql`.
- **`mou_invites`** — Tracks invitation links issued for external parties.
  Supports channels like WhatsApp, SMS, email, in-app. Allows invite status
  tracking and delivery metadata.
- **`verification_records`** — Tracks identity verification attempts for
  parties. Supports multiple providers, methods, retry counts, and statuses.

## Views

### `tenant_mou_stats`

- Precomputed per-tenant MOU statistics for dashboard queries.
- Defined as a `CREATE OR REPLACE VIEW` in `schema.sql` (migration 005).
- Aggregates: `total_mous`, `active_mous`, `expired_mous`, `expiring_soon`,
  `draft_mous`, `pending_signatures`, `pending_approvals`, `pending_reminders`,
  `overdue_obligations`, `finalization_rate`.
- Grouped by `tenant_id`.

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
