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

Persistence: if `DATABASE_URL` is unset, the app uses **PGlite** on disk under `.data/pglite` (created automatically). Set `DATABASE_URL` to a PostgreSQL 16 URL for production.

Clock: in-process, 250 ms ticks. `SIM_SPEED=demo` (default) means 1 second of wall time equals 15 minutes of simulation at 1×. `SIM_SPEED=ops` means 1 second = 1 minute. UI multipliers are 1×, 5×, 20×, 60×.

LLM: `LLM_PROVIDER=stub` (default). `openai` requires `OPENAI_API_KEY` (model `gpt-4o-mini`). `anthropic` requires `ANTHROPIC_API_KEY` (model `claude-sonnet-4-5`). Missing keys with a non-stub provider are a hard start error — there is no silent fallback.

Optional n8n: `N8N_SECRET`, `N8N_WEBHOOK_URL`. Inbound: `POST /integrations/n8n/inbound`.

## Vercel

Connect the GitHub repo. Root directory: repository root. Build command: `npm run build`. Output: Next.js (the web workspace). Set `AURANT_ROOT` is not needed if `seed/` is included in the deployment. **PGlite does not persist well on serverless.** Attach a Neon / Supabase / other EU Postgres instance and set `DATABASE_URL`. The in-process clock will sleep between requests; for a recorded demo, prefer Fly or Render so the worker stays warm. `SCENARIOS=demo` and `SEED=20261116`.

## Fly.io or Render (recommended for the live clock)

Build the `Dockerfile` in the repo root. Region: EU (for example `fra` or `ams`). Set `DATABASE_URL` to a managed Postgres, or leave it unset to use the container-local PGlite volume. Mount a volume at `/app/.data` if you want PGlite to survive restarts. Health check: `GET /`. Port 3000.

## Hosting intent

ARCHITECTURE.md prefers an EU region (Hetzner Falkenstein / Nürnberg, or IONOS DE). Do not force a US-only LLM.

Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.
