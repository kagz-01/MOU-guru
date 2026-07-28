# Operations Runbook

## 1. Local startup

1. Copy `.env.example` to `.env` and fill in the required values.
2. Ensure your database is reachable and run migrations/seeds:
   ```bash
   deno task db:setup
   ```
3. Start the app:
   ```bash
   ENABLE_CRON=false deno task start
   ```
4. For background agents/scheduler, enable cron:
   ```bash
   ENABLE_CRON=true deno task start
   ```

## 2. Required environment variables

- `DATABASE_URL` or `DB_HOST`/`DB_PORT`/`DB_USER`/`DB_PASSWORD`/`DB_NAME`
- `JWT_SECRET` (set to a strong random value)
- `GEMINI_API_KEY` or `OLLAMA_URL` for AI features
- `ALLOW_DEV_ENDPOINTS=true` only for local debugging
- Optional integrations: `RESEND_API_KEY`, `AFRICAS_TALKING_API_KEY`,
  `RELAYER_PRIVATE_KEY`, `POLYGON_RPC_URL`, `MOU_REGISTRY_ADDRESS`,
  `SLACK_WEBHOOK_URL`

## 3. AI configuration notes

- Gemini is preferred when `GEMINI_API_KEY` is configured.
- Ollama is used as a fallback when `OLLAMA_URL` is configured and Gemini is
  unavailable.
- The app will continue in local-rule-based mode if no AI backend is configured.

## 4. Health and troubleshooting

- Health endpoint:
  ```bash
  curl http://localhost:8000/api/health
  ```
- If the scheduler fails to start, confirm:
  - migrations were applied
  - the DB is reachable
  - `ENABLE_CRON=true`
  - `LOG_LEVEL` is set appropriately

## 5. Secrets and deployment checklist

- Never commit `.env`.
- Rotate any exposed API keys or private keys immediately.
- Prefer environment-managed secrets in deployment environments.
- Review `.env.example` before deploying to ensure placeholders are used.
- Keep `JWT_SECRET` and private keys unique per environment.

## 6. Notification System

### Architecture

The notification system has three layers:

1. **Cron Scheduler** (`automation/cron/scheduler.ts`) — runs every 6 hours:
   - Creates reminders for obligations due within 14 days
   - Sends scheduled reminders via email, SMS, and in-app
   - Retries failed reminders (max 3 attempts)
   - Detects and marks overdue obligations
   - Cleans up old processed reminders

2. **Backend Services** (`backend/services/`):
   - `notifications.ts` — Unified dispatcher (Resend email, Africa's Talking
     SMS, in-app DB)
   - `delivery.ts` — WhatsApp Business API adapter with SMS fallback

3. **Frontend Islands**:
   - `NotificationBell.tsx` — Real-time SSE-powered bell with unread count
   - Settings page at `/settings/notifications` — per-user channel toggles,
     quiet hours, timezone

### Notification Flow

```
Scheduler fires → Looks up obligation & contact info
                → Reads tenant admin's notification preferences
                → Dispatches via all enabled channels (email, SMS, in-app)
                → Respects quiet hours (suppresses non-critical)
                → Pushes real-time update via SSE
```

### User Preferences

Users configure notification settings at `/settings/notifications`:

- **Channel Toggles:** Email, SMS, WhatsApp, In-App (independently togglable)
- **Quiet Hours:** Start/end time + timezone — non-critical notifications
  suppressed
- **Reminder Defaults:** Days before obligation due (7, 14, or 30 days)
- **Calendar Sync:** Auto-add obligation deadlines to Google Calendar

Preferences are stored in the `notification_preferences` table and read by the
scheduler at dispatch time.

### Real-Time Updates

The `NotificationBell` connects to `/api/notifications/stream` (SSE) for
real-time push. When a notification is created, it's immediately pushed to the
user's browser without polling.

### Environment Variables

Required for notifications:

- `RESEND_API_KEY` — Email delivery (Resend)
- `AFRICAS_TALKING_API_KEY` / `AFRICAS_TALKING_USERNAME` — SMS delivery
- `WHATSAPP_BUSINESS_PHONE_NUMBER_ID` / `WHATSAPP_BUSINESS_ACCESS_TOKEN` —
  WhatsApp (optional)

## 7. Analytics Dashboard

### Data Visualization

The analytics page (`/analytics`) provides real-time operational intelligence:

- **KPI Cards:** Total MOUs, obligations, completion rate, overdue count,
  upcoming deadlines, financial risk exposure — with trend arrows (this month vs
  last month)
- **SVG Donut Charts:** Agreement status breakdown and obligation health
  distribution
- **Compliance Score:** Progress ring showing overall compliance (completion
  rate minus overdue penalty)
- **Obligation Heatmap:** 60-day calendar grid showing obligation density and
  overdue days
- **Upcoming Deadlines:** Table of obligations due in 30 days, color-coded by
  urgency
- **Party Activity:** Completed vs overdue bars per partner entity
- **Risk Breakdown:** Risk simulation levels with KES financial exposure
- **Obligation Velocity:** Created vs completed per month
- **Notification Delivery:** Email/SMS/in-app delivery stats with channel bars

### Real-Time Features

- **Auto-refresh:** KPI data polls every 60s via `/api/analytics/kpi`
- **Live Activity Feed:** Recent audit events with icons and relative timestamps
  (`/api/analytics/activity`)
- **Live Status Bar:** Shows refresh state and last updated time

### API Endpoints

- `GET /api/analytics/kpi` — Current KPI snapshot (auto-refreshed by island)
- `GET /api/analytics/activity` — Recent activity events from audit_logs

## 8. DevSecOps & Quality Assurance

MOU-Guru uses a specialized Python-based DevSecOps pipeline located in
`.agent/scripts/`.

- **Master Checklist:** Run `python .agent/scripts/checklist.py .` before any
  commit. This runs security scanners, linters, schema validation, and UX
  audits.
- **E2E Testing:** We use Playwright for end-to-end browser testing. Run
  `python .agent/skills/webapp-testing/scripts/playwright_runner.py .` to
  execute the UI tests.
- **UX Audit:** Run `python .agent/skills/frontend-design/scripts/ux_audit.py .`
  to ensure the platform conforms to the "Brutalist Trust" design system (e.g.
  no banned colors).
