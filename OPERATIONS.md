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

## 6. DevSecOps & Quality Assurance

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
