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
- `JWT_SECRET` (set to a strong random value — **required in production**)
- `GEMINI_API_KEY` or `OLLAMA_URL` for AI features
- `ALLOW_DEV_ENDPOINTS=true` only for local debugging
- Optional integrations: `RESEND_API_KEY`, `AFRICAS_TALKING_API_KEY`,
  `RELAYER_PRIVATE_KEY`, `POLYGON_RPC_URL`, `MOU_REGISTRY_ADDRESS`,
  `SLACK_WEBHOOK_URL`

### Translation (LibreTranslate)

Multi-party MOUs may involve parties speaking different languages (English,
Swahili, French, etc.). The translation service uses
[LibreTranslate](https://libretranslate.com/) — an open-source, self-hostable
translation engine.

- `LIBRETRANSLATE_URL` — (optional) URL of self-hosted LibreTranslate instance.
  If not set, the public `https://libretranslate.com/translate` endpoint is
  used.
- `LIBRETRANSLATE_API_KEY` — (optional) API key for self-hosted or paid
  LibreTranslate instances. Sent as `Authorization: Bearer <key>` header.

Default behavior:

- If `LIBRETRANSLATE_URL` is set → use the self-hosted instance
- If not set → use the public `https://libretranslate.com` instance
- If both translation endpoints fail → original text is returned unchanged

Example self-hosted setup:

```bash
# Self-host LibreTranslate (Docker)
docker run -d -p 5000:5000 libretranslate/libretranslate

# Point the app to it
export LIBRETRANSLATE_URL=http://localhost:5000
```

### Quick curl test

```bash
# Translate English to Spanish
curl -s -X POST "https://libretranslate.com/translate" \
  -H "Content-Type: application/json" \
  -d '{
    "q": "Hello, how are you?",
    "source": "en",
    "target": "es"
  }' | jq -r '.translatedText'

# Auto-detect language (Swahili to English)
curl -s -X POST "https://libretranslate.com/translate" \
  -H "Content-Type: application/json" \
  -d '{
    "q": "Habari yako?",
    "source": "auto",
    "target": "en"
  }' | jq -r '.translatedText'
```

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

MOU-Guru uses Deno's built-in tooling and a GitHub Actions CI pipeline.

### CI Pipeline

`.github/workflows/ci.yml` runs on every push to `main` and on all pull
requests:

1. `deno fmt --check` — enforces consistent formatting
2. `deno lint` — catches common mistakes and enforces style
3. `deno task check` — runs the full quality gate (see below)

### Quality Gate

```bash
deno task check
```

Runs formatting, linting, and type checking in one command. Use this before
every commit:

```bash
deno task check
```

### Database Commands

```bash
deno task db:setup    # Run migrations + seeds (one-time setup)
deno task db:migrate  # Run pending migrations only
```

## 9. Security Hardening Summary (v2026-07-29)

All 40 architecture audit issues resolved (4 critical, 22 high, 14 medium).

### Critical Fixes

| Issue                              | Fix                                                 |
| ---------------------------------- | --------------------------------------------------- |
| JWT secret hardcoded fallback      | Now requires `JWT_SECRET` env; throws in production |
| OTP bypass `123456`                | Removed from `identity.ts`                          |
| SQL injection in templates         | Parameterized queries + whitelist validation        |
| Cross-tenant data leaks (6 routes) | `requireMOUAccess` guard + JWT tenant check         |

### High Fixes

| Issue                                     | Fix                                                               |
| ----------------------------------------- | ----------------------------------------------------------------- |
| `getMOUById()` no tenant for internal ops | Added `getMOUByIdInternal()`                                      |
| `getAllParties()` no tenant scoping       | Now requires `tenantId`, joins through `mou_parties`              |
| File upload: no type/size/tenant check    | 10MB limit, type whitelist, sanitization, tenant ownership        |
| SSE endpoints no auth/tenant check        | JWT verify + `getMOUById(id, tenantId)`                           |
| Dev endpoints in production               | Now requires `DENO_ENV !== "production"`                          |
| Search used `DEFAULT_TENANT_ID`           | Now uses session `tenant_id` + JWT auth                           |
| Synthesis used `DEFAULT_TENANT_ID`        | Now uses session `tenant_id` + JWT auth                           |
| Team usage used `DEFAULT_TENANT_ID`       | Now uses session `tenant_id` + JWT auth                           |
| Settings notifications type-confused      | Now uses `authenticateRequest()` for user_id                      |
| Settings not persisted to DB              | `tenant_settings` table + rewritten compliance/integrations pages |
| No session invalidation on deactivation   | Token blacklist in `auth.ts` with TTL                             |
| Auth endpoints no rate limit              | Auth-specific rate limiter (60 req/min)                           |
| No logout endpoint                        | Added `POST /api/auth/logout`                                     |
| Guest dashboard bypass `?guest=true`      | Removed from middleware                                           |
| No request size limits                    | 10MB limit on `/api/*` routes                                     |
| `DEFAULT_LOGIN_PASSWORD` bypass           | Removed from `authenticateUser()`                                 |
| `signatory` role had no permissions       | Added `["mou:read"]` permission scope                             |
| `guest_collaborator` not in DB schema     | Added to CHECK constraint in `app_users.role`                     |

### Medium Fixes

| Issue                            | Fix                                                         |
| -------------------------------- | ----------------------------------------------------------- |
| Dispute simulation 2/10          | Built Simulator, Results, Panel islands                     |
| Amendment workflow incomplete    | Full approve/reject with auto-apply                         |
| Team management read-only        | Inline role edit + deactivation                             |
| KRA e-stamp mock only            | Dual provider (mock + real API), Kenya Stamp Duty Act rates |
| Reports no PDF/filters           | pdf-lib PDF + status/date filters                           |
| Blockchain verify no public page | `/verify` page with reference lookup, proof, PolygonScan    |
| Template parsing placeholder     | Server-side PDF (pdfjs-dist) + DOCX (mammoth.js)            |

### Commits

- `4a3c1c1` — Dispute simulation UI
- `d12a118` — Settings persistence, OTP bypass fix
- `0aba617` — Amendments, team mgmt, KRA stamp
- `973b681` — Search, templates, reports, blockchain, parsing
- `12df222` — Tenant guards, is_active check, mou_guard utility
- `53c0f11` — Token blacklist, auth rate limiting, logout API
- `285fecf` — Formatting pass + hardening
- `1dc9b4f` — Remove guest bypass, request size limits, remove password bypass

# Public demo preview

The one-click preview uses a dedicated synthetic tenant and a read-only viewer
session. It does not use or copy a customer account. To enable it:

1. Set `PG_CA_CERT_PATH` to the Supabase project root certificate and verify the
   database connection uses TLS.
2. Apply `database/migrations/012_align_live_preview_schema.sql` in a
   transaction.
3. Run `deno task db:seed-demo-preview` with `DATABASE_URL` set for the target
   database. The script inserts only the fixed demo tenant and its sample data.
4. Deploy the application code, then set `DEMO_LOGIN_ENABLED=true` in the app
   environment. Keep the preview data synthetic; demo writes are rejected.

Set `DEMO_LOGIN_ENABLED=false` to hide the preview entry point and disable
one-click demo sessions.

For Supabase production databases, use the root certificate downloaded from the
project's Database Settings. Set `PG_CA_CERT_PATH` for local runs or
`PG_CA_CERT` to the PEM value in Deno Deploy. The connection layer requires TLS
for `sslmode=require` and fails closed if certificate verification fails; do not
use `sslmode=prefer` or `sslmode=disable` in production.
