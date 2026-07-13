# MOU-Guru

MOU-Guru is a Fresh-based app for creating, managing, and tracking Memoranda of Understanding. It covers drafting, party management, clause analysis, obligation extraction, reminder automation, and report generation.

## Live Structure

- `backend/` contains the Fresh app entry files, middleware, route handlers, and API endpoints.
- `frontend/` contains shared UI components, islands, and Tailwind configuration.
- `database/` contains the connection helper, models, schema, and migrations.
- `automation/` contains the cron scheduler and background jobs.
- `utils/` contains shared auth, guard, notification, reminder, and reporting helpers.
- `reports/` stores generated report output.
- `static/` stores public assets.
- `tests/` contains unit and end-to-end test scaffolding.

## What It Does

- Draft and create MOUs
- Analyze clauses with AI and local fallback logic
- Extract obligations and create reminders
- Manage parties, signatories, and attachments
- Run scheduled background checks and reminder delivery
- Generate downloadable reports from saved MOUs

## Production Notes

- Heavy background work should stay off the request path.
- AI analysis should prefer local parsing first, with API fallback only when needed.
- Audit logging and compliance controls are documented in [COMPLIANCE.md](COMPLIANCE.md).
- The app is designed for low-bandwidth usage and can be extended with offline-first behavior.

## Development

Use `deno task start` to run the app, and `deno fmt`, `deno lint`, and `deno task check` to validate changes.
