# Database Migrations

All schema definitions have been consolidated into
[`../schema/schema.sql`](../schema/schema.sql).

That file is the **single source of truth** for the entire MOU-Guru database
structure. Run it once against a fresh CockroachDB instance to initialize the
full schema.

## History (what was merged)

| Old File                   | What It Added                                            | Now In schema.sql |
| -------------------------- | -------------------------------------------------------- | ----------------- |
| `001_initial.sql`          | Base tables (users, departments, mous, milestones, etc.) | ✅ Yes            |
| `002_audit_hash.sql`       | `payload_hash` + `previous_hash` columns on `audit_logs` | ✅ Yes            |
| `003_binding_metadata.sql` | `binding_metadata JSONB` on `mous`                       | ✅ Yes            |
| `004_notifications.sql`    | `notifications` table                                    | ✅ Yes            |
| `005_multitenant.sql`      | `tenants` table, `tenant_id` on all core tables, RLS     | ✅ Yes            |
