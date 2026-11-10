# Deploy

v1 is a Next.js 15 app (`apps/web`) plus the simulation engine (`packages/sim`). Seed data lives in `seed/`. There is no authentication in v1.

## Local

```bash
npm install
npm run dev          # http://127.0.0.1:3000
npm run build && npm start
npm test             # grader / tools / euro formula
npm run test:e2e     # Playwright smoke of every route
```

Persistence: if `DATABASE_URL` is unset, the app uses **PGlite** on disk under `.data/pglite` (created automatically). Live simulation state is also written to `.data/runtime-snapshot.json` and the `runtime_state` table so a restart resumes the same clock, tickets and bookings. Company settings (hours, catchment, economics) persist in `.data/settings.json`. Set `DATABASE_URL` to a PostgreSQL 16 URL for production.

Clock: **single-command dev** (`npm run dev`) runs the clock in-process inside Next.js. `apps/worker` is the separate process described in ARCHITECTURE.md — start it with `npm run worker` when `DATABASE_URL` is set, and start the web app with `AURANT_CLOCK=external` so only the worker advances the clock. Do not run the worker and the in-process clock against the same PGlite directory. When `AURANT_CLOCK=external`, the Next API routes (`/api/state`, `/api/events`, `/api/sim`, `/api/settings`, world inbound/chat, n8n inbound and tools) proxy to the worker (`WORKER_URL`, default `http://127.0.0.1:8787`). PGlite cannot be shared across processes; use Postgres (`DATABASE_URL`) for the two-process layout. Example: `DATABASE_URL=postgres://… npm run worker` and `DATABASE_URL=postgres://… AURANT_CLOCK=external WORKER_URL=http://127.0.0.1:8787 npm start`. Ticks are 250 ms. `SIM_SPEED=demo` (default) means 1 second of wall time equals 15 minutes of simulation at 1×. `SIM_SPEED=ops` means 1 second = 1 minute. UI multipliers are 1×, 5×, 20×, 60×.

LLM: `LLM_PROVIDER=stub` (default). `openai` requires `OPENAI_API_KEY` (model `gpt-4o-mini`). `anthropic` requires `ANTHROPIC_API_KEY` (model `claude-sonnet-4-5`). Missing keys with a non-stub provider are a hard start error — there is no silent fallback.

Optional n8n: `N8N_SECRET`, `N8N_WEBHOOK_URL`. Inbound: `POST /integrations/n8n/inbound`. Outbound (when the webhook URL is set): `ticket.created`, `appointment.booked`, `ticket.escalated` — one retry after 5 s, then the failure is logged and the agent run still stands. The five CRM tools are also available at `POST /integrations/tools/:name` with the same secret header.

Eval: `npm run eval` (stub) or `npm run eval -- --provider openai`. Demo recording: `npm run record-demo` writes `screenshots/demo.webm` and `screenshots/demo.mp4` at 1440×900. LLM-mode recording: `DEMO_PROVIDER=openai DEMO_OUT=demo-llm npm run record-demo` writes `screenshots/demo-llm.mp4` (app must already be running with the same provider key).

## Vercel

Connect the GitHub repo. Root directory: repository root. Build command: `npm run build`. Output: Next.js (the web workspace). Set `AURANT_ROOT` is not needed if `seed/` is included in the deployment. **PGlite does not persist well on serverless.** Attach a Neon / Supabase / other EU Postgres instance and set `DATABASE_URL`. The in-process clock will sleep between requests; for a recorded demo, prefer Fly or Render so the worker stays warm. `SCENARIOS=demo` and `SEED=20261116`.

## Fly.io or Render (recommended for the live clock)

Build the `Dockerfile` in the repo root. Region: EU (for example `fra` or `ams`). Set `DATABASE_URL` to a managed Postgres, or leave it unset to use the container-local PGlite volume. Mount a volume at `/app/.data` if you want PGlite to survive restarts. Health check: `GET /`. Port 3000.

## Hosting intent

ARCHITECTURE.md prefers an EU region (Hetzner Falkenstein / Nürnberg, or IONOS DE). Do not force a US-only LLM.

Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.
