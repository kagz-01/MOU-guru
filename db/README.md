# MOU-Guru Database Setup Guide

## Overview

This document guides you through setting up MOU-Guru's production database using **CockroachDB** (a PostgreSQL-compatible distributed database).

## Architecture

- **Database**: CockroachDB (PostgreSQL-compatible)
- **Driver**: Deno Postgres v0.17.0
- **Connection Pool**: 20 connections
- **Schema**: UUID-based primary keys with comprehensive support for Phase 3 (Autonomous Agent Layer)

## Setup Instructions

### 1. Install CockroachDB Locally (Development)

#### Windows
```powershell
# Download from https://www.cockroachdb.com/download
# Or use Chocolatey
choco install cockroachdb
```

#### Linux/Mac
```bash
# Using Homebrew (Mac)
brew install cockroachdb/tap/cockroach

# Linux - download from https://www.cockroachdb.com/download
```

### 2. Start CockroachDB

#### Local Single-Node Development Server
```bash
cockroach start-single-node --insecure --store=type=mem,size=1GB
```

This starts a CockroachDB instance on:
- **Host**: localhost
- **Port**: 26257
- **Admin UI**: http://localhost:8080

#### Docker (Recommended for Local Development)
```bash
docker run -d --name=crdb \
  -p 26257:26257 \
  -p 8080:8080 \
  cockroachdb/cockroach:latest \
  start-single-node --insecure
```

### 3. Create Database and Initialize Schema

```bash
# Connect to CockroachDB
cockroach sql --insecure

# Create the database
CREATE DATABASE moudb;
USE moudb;
```

Then paste the entire contents of [`schema.sql`](schema.sql) into the CockroachDB shell.

### 4. Configure Environment Variables

Create a `.env` file in your project root:

```bash
# CockroachDB Connection (choose one)

# Option A: Direct configuration (for local development)
DB_HOST=localhost
DB_PORT=26257
DB_NAME=moudb
DB_USER=root
DB_PASSWORD=

# Option B: Connection string (for cloud deployments)
DATABASE_URL=postgresql://root@localhost:26257/moudb?sslmode=disable
```

### 5. Verify Connection

```typescript
// Test in your Deno application
import { getConnection } from "./db/connection.ts";

const conn = await getConnection();
const result = await conn.queryObject`SELECT COUNT(*) as count FROM app_users`;
console.log(result.rows);
conn.release();
```

## Schema Structure

### Core Tables

#### **app_users** - User Authentication & RBAC
- `user_id` (UUID) - Primary key
- `email` (VARCHAR) - Unique user email
- `full_name` (VARCHAR)
- `password_hash` (VARCHAR) - Bcrypt or Argon2 hashed
- `role` (VARCHAR) - admin | editor | viewer | signatory
- `department_id` (UUID) - Foreign key to departments
- `is_active` (BOOLEAN) - Soft delete support
- `last_login` (TIMESTAMP) - For audit trails
- Indexes: email, department_id, is_active

#### **mous** - Master of Understanding documents
- `mou_id` (UUID) - Primary key
- `reference_no` (VARCHAR) - Unique reference (e.g., "MOU-2025-001")
- `title`, `description`, `start_date`, `end_date`
- `status` - Draft | Pending Approval | Active | Expired | Terminated | Renewed
- `confidentiality_level` - public | internal | confidential | secret
- `governing_law`, `ip_terms`, `renewal_terms`, `termination_clause`
- `owning_department_id` (UUID)
- `created_by` (UUID)
- `pqc_hash` (VARCHAR) - Post-Quantum Cryptography hash for immutability
- `blockchain_tx_hash` (VARCHAR) - Phase 4 feature
- `is_finalized` (BOOLEAN), `finalized_at` (TIMESTAMP)
- Indexes: status, department_id, created_by, finalized status

#### **obligations** - Phase 3: AI-Extracted Obligations (AUTONOMOUS AGENT)
- `obligation_id` (UUID) - Primary key
- `mou_id` (UUID) - Reference to parent MOU
- `responsible_party_id` (UUID) - Which party is responsible
- `title`, `description`
- `obligation_type` - payment | delivery | reporting | compliance | etc.
- `due_date` (DATE)
- `due_date_type` - fixed | relative | recurring
- `recurring_pattern` - monthly | quarterly | annually
- `status` - Pending | In Progress | Completed | Overdue | Waived
- `extracted_by_ai` (BOOLEAN) - Indicates AI auto-extraction
- `ai_confidence_score` (DECIMAL) - 0.00 to 1.00 confidence rating
- `reminder_days_before` (INT) - Days before due date to send reminder
- Indexes: mou_id, due_date, status, extracted_by_ai

#### **reminders** - Phase 3: Autonomous Notification System
- `reminder_id` (UUID) - Primary key
- `obligation_id` (UUID) - Which obligation is this reminder for?
- `mou_id` (UUID) - Which MOU context
- `recipient_contact_id` (UUID) - Who to notify
- `reminder_type` - email | slack | sms | in_app
- `scheduled_for` (TIMESTAMP) - When to send
- `sent_at`, `read_at` (TIMESTAMP) - Delivery & engagement tracking
- `message_template`, `message_body`
- `status` - Scheduled | Sent | Failed | Cancelled
- `retry_count` (INT) - Number of failed attempts
- `error_message` - Reason for failure
- Indexes: scheduled_for, status, sent_at

#### **dispute_simulations** - Phase 3: What-If Scenario Analysis
- `simulation_id` (UUID) - Primary key
- `mou_id` (UUID)
- `created_by` (UUID)
- `scenario_title`, `scenario_description`
- `breach_party_id` (UUID)
- `ai_analysis` - RAG-based legal risk analysis
- `legal_risk_level` - low | medium | high | critical
- `recommended_remedies` - AI-generated remediation strategies
- `estimated_impact_financial` (DECIMAL)
- Indexes: mou_id, legal_risk_level

### Supporting Tables

- **organizations** - Multi-tenant support
- **departments** - Organizational hierarchy
- **parties** - External parties (clients, vendors)
- **contacts** - Contact information for parties
- **mou_parties** - Junction table linking MOUs to parties
- **milestones** - High-level tracking
- **signatories** - Digital signature management
- **attachments** - File storage metadata
- **amendments** - Version control & change tracking
- **audit_logs** - Complete audit trail (HIPAA/SOC2 compliant)
- **mou_analytics** - Performance metrics & dashboard data
- **user_sessions** - Session management
- **system_settings** - Configuration management

## Migration Strategy

### From Old MOCK_DB to CockroachDB

1. **Stop using MOCK_DB**:
   ```bash
   unset MOCK_DB
   # or in your .env:
   MOCK_DB=false
   ```

2. **Initialize schema**:
   ```bash
   cockroach sql --insecure < db/schema.sql
   ```

3. **Data migration** (if migrating from old database):
   - Use [Migration Tools](migrations/) in the project
   - Run automated migration scripts in sequential order

4. **Verify data integrity**:
   ```sql
   SELECT TABLE_NAME, COUNT(*) as row_count
   FROM information_schema.tables t
   LEFT JOIN mous ON 1=1
   GROUP BY TABLE_NAME;
   ```

## Connection Examples

### Basic Query (Deno)
```typescript
import { queryObject } from "./db/connection.ts";

const users = await queryObject<User>(
  "SELECT * FROM app_users WHERE is_active = $1",
  [true]
);
```

### Transaction Example
```typescript
import { beginTransaction, commit, rollback } from "./db/connection.ts";

const conn = await beginTransaction();
try {
  await conn.query`
    INSERT INTO obligations (...) VALUES (...)
  `;
  await conn.query`
    INSERT INTO reminders (...) VALUES (...)
  `;
  await commit(conn);
} catch (err) {
  await rollback(conn);
  throw err;
}
```

## Performance Optimization

### Indexing Strategy
- **Foreign Keys**: Automatically indexed
- **Search Fields**: email, reference_no, status
- **Time-based Queries**: due_date, scheduled_for, created_at
- **Status Filters**: status, is_active, is_finalized

### Connection Pool
- Default: 20 connections
- Adjust in `db/connection.ts` for your workload:
  ```typescript
  const POOL_CONNECTIONS = 20; // Increase for high concurrency
  ```

### Query Best Practices
1. Always use parameterized queries (`$1, $2, etc.`)
2. Add `LIMIT` to large result sets
3. Use `INDEX` for frequent WHERE clauses
4. Batch inserts for obligations/reminders

## Monitoring & Debugging

### CockroachDB Admin UI
Navigate to: **http://localhost:8080**

### Check Database Health
```bash
cockroach sql --insecure -e "SELECT COUNT(*) FROM mous;"
```

### View Query Performance
```sql
SELECT * FROM crdb_internal.node_runtime_info;
```

## Cloud Deployment (CockroachDB Cloud)

### Create a CockroachDB Cloud Cluster
1. Visit [cockroachdb.cloud](https://cockroachdb.cloud)
2. Create a **Free Tier** or **Dedicated** cluster
3. Download the CA certificate
4. Set `DATABASE_URL` environment variable:
   ```
   DATABASE_URL=postgresql://user:password@your-cluster.crdb.io:26257/moudb?sslmode=require&sslcert=/path/to/ca.crt
   ```

### Environment Variables for Production
```bash
DATABASE_URL=postgresql://user:password@<cluster>.crdb.io:26257/moudb?sslmode=require
DB_POOL_SIZE=20
NODE_ENV=production
```

## Backup & Restore

### Local Backup (Development)
```bash
cockroach dump moudb > moudb_backup.sql
```

### Restore from Backup
```bash
cockroach sql --insecure < moudb_backup.sql
```

### Cloud Backups (Automated)
CockroachDB Cloud handles automated backups. Access them via the Cloud Console.

## Troubleshooting

### Connection Refused
- Verify CockroachDB is running: `cockroach node status --insecure`
- Check firewall/port 26257

### Schema Errors
- Check for duplicate table definitions
- Verify all foreign key references exist
- Use `SHOW TABLES;` in CockroachDB shell

### Performance Issues
- Check index usage: `EXPLAIN SELECT ...`
- Monitor connection pool saturation
- Review `audit_logs` for problematic queries

## Next Steps

1. ✅ Database schema created
2. 🚀 **Phase 3 Features Ready**:
   - [AI Obligation Extractor](../routes/api/mou/analyze.ts)
   - [Autonomous Reminder System](../cron.ts)
   - [Dispute Simulator](../routes/api/mou/simulate.ts)
3. Phase 4: Blockchain integration (optional)
5. Phase 5: Enterprise security hardening

---

**Need help?** Check the [MOU-Guru README](../README.md) or implementation plan.
