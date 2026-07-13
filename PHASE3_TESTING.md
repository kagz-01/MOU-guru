# Phase 3: Complete Integration & Testing Guide

## Overview

Phase 3 implements three autonomous AI-powered features for MOU-Guru:
1. **AI Obligation Extractor** - Automatically extract obligations from MOU text
2. **Autonomous Reminder Scheduler** - Auto-send deadline reminders (cron job)
3. **Dispute Simulator** - What-if legal risk analysis

---

## Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                    MOU Lifecycle Flow (Phase 3)                 │
└─────────────────────────────────────────────────────────────────┘

1. USER CREATES MOU
   ↓
   POST /api/mou/create
   └─→ Calls /api/mou/analyze (auto-extraction)
       ├─ Gemini/Ollama/Local AI
       └─ Stores obligations in DB

2. AUTONOMOUS SCHEDULER (cron.ts)
   ↓
   Runs every 6 hours
   ├─ Scans upcoming obligations (14 days ahead)
   ├─ Creates reminders in DB
   ├─ Sends notifications (email/Slack/SMS/in-app)
   ├─ Tracks overdue obligations
   └─ Retries failed reminders (max 3x)

3. USER SIMULATES DISPUTES
   ↓
   POST /api/mou/simulate
   ├─ User provides "what-if" scenario
   ├─ AI loads MOU context + obligations
   ├─ Gemini/Ollama/Local AI analyzes legal risk
   └─ Stores simulation results (for audit trail)
```

---

## Environment Setup

### 1. Database Configuration

```bash
# .env
DB_HOST=localhost
DB_PORT=26257
DB_NAME=moudb
DB_USER=root
MOCK_DB=false
```

### 2. AI Provider Configuration

**Option A: Gemini API (Recommended)**
```bash
GEMINI_API_KEY=your_gemini_api_key_here
```

**Option B: Ollama (Local)**
```bash
OLLAMA_URL=http://localhost:11434
OLLAMA_MODEL=llama3  # or mistral, neural-chat, etc.
```

**Option C: Fallback (Local Rule-Based)**
```bash
# No additional config needed - uses pattern matching
```

### 3. Notification Configuration

**Email (SMTP)**
```bash
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-specific-password
SMTP_FROM=noreply@mou-guru.com
```

**Slack Webhooks**
```bash
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/YOUR/WEBHOOK/URL
```

---

## Testing Workflow

### Phase 3a: Test Obligation Extraction

#### Test 1: Create MOU with Auto-Extract

```bash
curl -X POST http://localhost:8000/api/mou/create \
  -H "Content-Type: application/json" \
  -H "Cookie: auth_token=YOUR_AUTH_TOKEN" \
  -d '{
    "reference_no": "TEST-2025-001",
    "title": "Sample Partnership MOU",
    "description": "Party A shall pay $10,000 monthly. Party B must deliver reports quarterly.",
    "start_date": "2025-01-01",
    "end_date": "2026-12-31",
    "governing_law": "New York",
    "ip_terms": "All IP shall belong to Party A",
    "renewal_terms": "Auto-renew annually",
    "termination_clause": "Either party may terminate with 90 days notice",
    "confidentiality_level": "confidential",
    "owning_department_id": "your-department-uuid",
    "auto_extract_obligations": true
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "mou_id": "550e8400-e29b-41d4-a716-446655440000",
  "obligations_extracted": 5,
  "obligations": [
    {
      "obligation_id": "...",
      "title": "Monthly Payment",
      "description": "Party A shall pay $10,000 monthly",
      "type": "payment",
      "due_date": "2025-02-01",
      "status": "Pending",
      "ai_confidence_score": 0.92,
      "reminder_days_before": 7
    },
    ...
  ],
  "analysis": {
    "riskScore": 25,
    "flaggedRisks": [...]
  }
}
```

#### Test 2: Call Analyze Endpoint Directly

```bash
curl -X POST http://localhost:8000/api/mou/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "mou_id": "550e8400-e29b-41d4-a716-446655440000",
    "party_id": "user-uuid",
    "title": "Partnership MOU",
    "description": "Party A agrees to provide consulting services. Party B shall pay invoices within 30 days.",
    "ip_terms": "IP ownership to be determined",
    "renewal_terms": "Auto-renews annually",
    "termination_clause": "60 days termination notice required"
  }'
```

**Check Database:**
```sql
SELECT * FROM obligations 
WHERE mou_id = '550e8400-e29b-41d4-a716-446655440000'
ORDER BY due_date ASC;
```

---

### Phase 3b: Test Autonomous Reminder Scheduler

#### Test 1: Trigger Cron Job

Start the cron job:
```bash
deno run -A cron.ts
```

**Expected Output:**
```
🚀 Starting MOU-Guru Phase 3 Autonomous Reminder Scheduler...

🕐 Starting automated cron tasks at: 2025-01-13T10:30:00Z
📅 Task 1: Creating reminders for upcoming obligations...
  Found 3 upcoming obligations
  ✓ Created reminder for obligation: Monthly Payment
📧 Task 2: Sending scheduled reminders...
  Found 2 reminders to send
  ✓ Sent reminder for: Monthly Payment
🔄 Task 3: Retrying failed reminders...
  Found 0 failed reminders to retry
⚠️  Task 4: Checking for overdue obligations...
  Found 0 overdue obligations
🧹 Task 5: Cleaning up old processed reminders...
✅ All cron tasks completed successfully
```

#### Test 2: Verify Reminders Created

```sql
SELECT * FROM reminders 
WHERE mou_id = '550e8400-e29b-41d4-a716-446655440000'
ORDER BY created_at DESC
LIMIT 5;
```

#### Test 3: Verify Notification Sending

Check console output for notification logs:
```
📬 Sending email reminder for: Monthly Payment
✉️  Would send email to: user@example.com
   Subject: Reminder: Monthly Payment - Due 2025-02-01
```

Or check Slack (if configured):
- Notifications should appear in configured Slack channel
- Message format shows obligation details with due date

#### Test 4: Force Overdue Status Update

Create an obligation with past due date:
```sql
INSERT INTO obligations (
  mou_id, responsible_party_id, title, description, obligation_type,
  due_date, due_date_type, status, extracted_by_ai, reminder_days_before, created_at, updated_at
) VALUES (
  '550e8400-e29b-41d4-a716-446655440000',
  'party-uuid',
  'Test Overdue Obligation',
  'This obligation is already past due',
  'performance',
  '2024-12-01'::date,
  'fixed',
  'Pending',
  false,
  7,
  now(),
  now()
);
```

Run cron again - should mark as "Overdue":
```
⚠️  Task 4: Checking for overdue obligations...
  Found 1 overdue obligations
  ⚠️  Marked overdue: Test Overdue Obligation
```

---

### Phase 3c: Test Dispute Simulator

#### Test 1: Create Dispute Scenario

```bash
# First, finalize an MOU (required for dispute simulation)
curl -X POST http://localhost:8000/api/mou/550e8400-e29b-41d4-a716-446655440000/finalize \
  -H "Cookie: auth_token=YOUR_AUTH_TOKEN"
```

Then simulate a dispute:
```bash
curl -X POST http://localhost:8000/api/mou/simulate \
  -H "Content-Type: application/json" \
  -H "Cookie: auth_token=YOUR_AUTH_TOKEN" \
  -d '{
    "mou_id": "550e8400-e29b-41d4-a716-446655440000",
    "scenario_title": "Payment Default Scenario",
    "scenario_description": "Party B fails to pay the monthly $10,000 invoice for 60 days despite three payment reminders.",
    "breach_party_id": "party-b-uuid",
    "breach_scenario": "Non-payment breach"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "simulation_id": "660e8400-e29b-41d4-a716-446655440001",
  "scenario_title": "Payment Default Scenario",
  "legal_risk_level": "critical",
  "ai_analysis": "This scenario describes a material breach of contract. Non-payment for 60 days demonstrates intent to default...",
  "recommended_remedies": "1. Send formal demand letter\n2. Consider termination of services\n3. Escalate to collections\n4. Prepare for litigation",
  "estimated_impact_text": "Significant financial and reputational impact...",
  "estimated_impact_financial": 50000
}
```

#### Test 2: Test All Risk Levels

```bash
# Test HIGH RISK scenario
curl -X POST http://localhost:8000/api/mou/simulate \
  -H "Content-Type: application/json" \
  -H "Cookie: auth_token=YOUR_AUTH_TOKEN" \
  -d '{
    "mou_id": "550e8400-e29b-41d4-a716-446655440000",
    "scenario_title": "Delayed Deliverable",
    "scenario_description": "Party B is 30 days late delivering the quarterly report due January 30th.",
    "breach_scenario": "Late delivery (30 days)"
  }'
```

**Expected Risk Levels:**
- `critical`: Total breach, termination rights, major financial impact
- `high`: Material breach, significant impact
- `medium`: Moderate breach, manageable
- `low`: Minor issue, easily resolved

#### Test 3: Query Simulations

```sql
SELECT simulation_id, scenario_title, legal_risk_level, estimated_impact_financial
FROM dispute_simulations
WHERE mou_id = '550e8400-e29b-41d4-a716-446655440000'
ORDER BY created_at DESC;
```

---

## Complete End-to-End Workflow

### Scenario: New Partnership MOU

```bash
# 1. Create MOU with auto-extracted obligations
POST /api/mou/create
  → 5 obligations extracted
  → Risk analysis: LOW (25/100)

# 2. Wait for cron to run (or trigger manually)
# → Reminders created for upcoming deadlines
# → Email sent to stakeholders

# 3. User logs in after 1 week
# → Sees upcoming obligations dashboard
# → Acknowledges reminder receipt

# 4. Scenario: "What if payment is late?"
POST /api/mou/simulate
  → Legal analysis: HIGH RISK
  → Suggested actions: Send demand letter, escalate
  → Estimated impact: $25,000

# 5. MOU Execution
# → All obligations tracked
# → Reminders sent automatically
# → Disputes resolved through simulator recommendations
```

---

## Monitoring & Debugging

### Check Cron Job Health

```bash
# Verify cron is running (should see logs every 6 hours)
tail -f /var/log/mou-guru/cron.log

# Check for errors
grep -i error /var/log/mou-guru/cron.log
```

### Database Audit Trail

```sql
-- Check all reminder activities
SELECT reminder_id, obligation_id, status, sent_at, error_message
FROM reminders
WHERE created_at > now() - INTERVAL '24 hour'
ORDER BY created_at DESC;

-- Check obligation status changes
SELECT obligation_id, title, status, updated_at
FROM obligations
WHERE updated_at > now() - INTERVAL '24 hour'
ORDER BY updated_at DESC;

-- Check dispute simulations
SELECT simulation_id, scenario_title, legal_risk_level, created_at
FROM dispute_simulations
ORDER BY created_at DESC
LIMIT 10;
```

### Common Issues

**Issue: Reminders not sending**
- Check SMTP/Slack configuration in `.env`
- Verify notification provider credentials
- Check error_message in reminders table

**Issue: Obligations not extracted**
- Verify MOU has adequate description/terms
- Check AI provider (Gemini API key, Ollama running)
- Inspect obligations table for extraction results

**Issue: Dispute Simulator not working**
- Ensure MOU is finalized (is_finalized = true)
- Verify AI provider is configured
- Check error logs for API failures

---

## Production Deployment Checklist

- [ ] CockroachDB cluster running in production
- [ ] SSL/TLS certificates configured
- [ ] Email service integrated (SendGrid, Mailgun, AWS SES)
- [ ] Slack webhook(s) configured for notifications
- [ ] Cron job monitoring (Prometheus, DataDog, etc.)
- [ ] Rate limiting on `/api/mou/analyze` and `/api/mou/simulate`
- [ ] Audit logging enabled for compliance
- [ ] Backup strategy for obligations & simulations
- [ ] Failover strategy for reminder delivery
- [ ] Load testing for cron performance at scale

---

## Next Phase (Phase 4 & 5)

- **Phase 4**: Blockchain integration for immutable MOU hashes
- **Phase 5**: Enterprise security hardening (OAuth2, SSO, RBAC)

---

**Questions?** Refer to [db/README.md](../db/README.md) for database setup or [implementation_plan.md](../implementation_plan.md) for roadmap details.
