
> **Archived (Nov 2026):** the live Fly deployment was shut down. A static archive (no live AI; recordings kept) is at https://aurant-haper-sim.vercel.app, built with `npm run build:archive`.
# Deploy

Live demo (always on, region `fra`): **https://aurant-haper-sim.fly.dev/**

v1 is a Next.js 15 app (`apps/web`) plus the simulation engine (`packages/sim`). Seed data lives in `seed/`. There is no authentication in v1.

Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.

## Local

```bash
npm install
npm run dev          # http://127.0.0.1:3000
npm run build && npm start
npm test             # grader / tools / euro formula
npm run test:e2e     # Playwright smoke of every route
```

Persistence: if `DATABASE_URL` is unset, the app uses **PGlite** on disk under `.data/pglite` (created automatically). Live simulation state is also written to `.data/runtime-snapshot.json` and the `runtime_state` table so a restart resumes the same clock, tickets and bookings. Company settings (hours, catchment, economics) persist in `.data/settings.json`. Set `DATABASE_URL` to a PostgreSQL 16 URL if you want a separate Postgres. The production demo does not use a paid Postgres cluster.

Clock: **single-command dev** (`npm run dev`) runs the clock in-process inside Next.js. `apps/worker` is the separate process described in ARCHITECTURE.md — start it with `npm run worker` when `DATABASE_URL` is set, and start the web app with `AURANT_CLOCK=external` so only the worker advances the clock. Do not run the worker and the in-process clock against the same PGlite directory. When `AURANT_CLOCK=external`, the Next API routes (`/api/state`, `/api/events`, `/api/sim`, `/api/settings`, world inbound/chat, n8n inbound and tools) proxy to the worker (`WORKER_URL`, default `http://127.0.0.1:8787`). PGlite cannot be shared across processes; use Postgres (`DATABASE_URL`) for the two-process layout. Example: `DATABASE_URL=postgres://… npm run worker` and `DATABASE_URL=postgres://… AURANT_CLOCK=external WORKER_URL=http://127.0.0.1:8787 npm start`. Ticks are 250 ms. `SIM_SPEED=demo` (default) means 1 second of wall time equals 15 minutes of simulation at 1×. `SIM_SPEED=ops` means 1 second = 1 minute. UI multipliers are 1×, 5×, 20×, 60×. Set `AUTO_PLAY=1` to start the clock on a fresh boot (production default). A restored snapshot keeps the saved play/pause state.

LLM: `LLM_PROVIDER=stub` (default locally). `openai` requires `OPENAI_API_KEY` (model `gpt-4.1-mini`, overridable with `OPENAI_MODEL`). `anthropic` requires `ANTHROPIC_API_KEY` (model `claude-sonnet-4-5`). Missing keys with a non-stub provider are a hard start error — there is no silent fallback to another vendor. In production the paid providers are also capped by `LLM_MAX_CALLS_PER_HOUR` (default **40** complete() calls in a rolling hour). When the cap is hit the agent falls back to the deterministic stub until a slot frees. Set the env to `0` to force the stub, or to a positive integer to override the cap. The cap is unset (unlimited) outside production so `npm run eval` is not throttled.

Optional n8n: `N8N_SECRET`, `N8N_WEBHOOK_URL`. Inbound: `POST /integrations/n8n/inbound`. Outbound (when the webhook URL is set): `ticket.created`, `appointment.booked`, `ticket.escalated` — one retry after 5 s, then the failure is logged and the agent run still stands. The five CRM tools are also available at `POST /integrations/tools/:name` with the same secret header.

Eval: `npm run eval` (stub) or `npm run eval -- --provider openai`. Demo recording: `npm run record-demo` writes `screenshots/demo.webm` and `screenshots/demo.mp4` at 1440×900. LLM-mode recording: `DEMO_PROVIDER=openai DEMO_OUT=demo-llm npm run record-demo` writes `screenshots/demo-llm.mp4` (app must already be running with the same provider key).

## Fly.io (production)

The public demo is app `aurant-haper-sim` in org `personal`, region **fra** (Frankfurt). Config lives in `fly.toml`. The image is built from the repo-root `Dockerfile` (Next.js `output: "standalone"`, started with `node apps/web/server.js` on `0.0.0.0:3000` — do not use `next start` in the image).

Layout:

- One process, in-process sim clock (`AURANT_CLOCK` unset).
- One `shared-cpu-1x` machine with **1 GB** RAM, `auto_stop` off, `min_machines_running = 1` (24/7).
- Persistence: **PGlite + JSON snapshot** on a **1 GB** Fly volume `aurant_data` mounted at `/app/.data`. No managed Postgres.
- Provider: `LLM_PROVIDER=openai`, model `gpt-4.1-mini`, cap `LLM_MAX_CALLS_PER_HOUR=40`.
- Default scenario set is the three recorded-demo personas (`SCENARIOS=demo`, `SEED=20261116`, `SIM_SPEED=demo`, `AUTO_PLAY=1`).
- Health check: `GET /`. Runtime pulse: `GET /api/health`. Live state: `GET /api/state` and SSE `GET /api/events`.

### Recreate or update

```bash
# once: app + volume (skip if they already exist)
flyctl apps create aurant-haper-sim --org personal
flyctl volumes create aurant_data --region fra --size 1 --app aurant-haper-sim --yes
flyctl ips allocate-v4 --shared --app aurant-haper-sim
flyctl ips allocate-v6 --app aurant-haper-sim

# set the OpenAI key without printing it
umask 077
SECRET_FILE=$(mktemp)
python3 -c 'import os,sys; open(sys.argv[1],"w").write("OPENAI_API_KEY="+os.environ["OPENAI_API_KEY"]+"\n")' "$SECRET_FILE"
flyctl secrets import --app aurant-haper-sim < "$SECRET_FILE"
rm -f "$SECRET_FILE"

# from the repo root
flyctl deploy --remote-only --depot=false --app aurant-haper-sim
```

`--depot=false` uses Fly’s classic remote builder. Depot is the default but has been flaky from this environment; either builder is fine if it completes. The first Docker build must not fetch Google Fonts at compile time — IBM Plex is bundled via `@fontsource/*`.

Useful checks:

```bash
curl -sS https://aurant-haper-sim.fly.dev/api/health
flyctl status --app aurant-haper-sim
flyctl logs --app aurant-haper-sim
flyctl machine restart 891111ef4e4678 --app aurant-haper-sim   # current machine id; confirm tickets and clock resume
```

Do not change or restart the other apps in this org (`bullet-time`, `gastarbajter-*`, and the rest). They are unrelated.

### Cost (November 2026 list prices)

- Fly machine, `shared-cpu-1x` / 1 GB, always on in **fra**: **$7.73 / 30 days**. A 1 GB volume is **$0.15 / month**. Shared IPv4 and the first certificates are free. A little HTTPS egress is extra ($0.02/GB in Europe). Expect about **$8 / month** for this app, plus usage tax if any.
- OpenAI `gpt-4.1-mini`: the recorded-demo set is three personas / six inbound messages. A full 47-scenario eval was about **$0.11** (127 calls). After the first play the clock keeps running but no further model calls are made until someone resets, injects a case, or writes in via the world site. Typical idle spend is **about $0 / day**. The hourly cap of 40 paid `complete()` calls bounds a busy public day to about **$0.80–$1.00** (40 × 24 × ~$0.0009). Raising the UI speed does not raise the cap.

## Vercel

Connect the GitHub repo. Root directory: repository root. Build command: `npm run build`. Output: Next.js (the web workspace). **PGlite does not persist well on serverless.** Attach a Neon / Supabase / other EU Postgres instance and set `DATABASE_URL`. The in-process clock will sleep between requests; for a recorded demo, prefer Fly so the process stays warm. `SCENARIOS=demo` and `SEED=20261116`.

## Hosting intent

ARCHITECTURE.md prefers an EU region (Hetzner Falkenstein / Nürnberg, or IONOS DE). The live demo is on Fly.io Frankfurt (`fra`). Do not force a US-only LLM.

Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.

## Static archive on Vercel (Nov 2026)

Active development stopped on 11 Nov 2026. The archive is a fully static export: no server, no database, no SSE, no OpenAI and no Fly Machines calls. One flag switches it on: `NEXT_PUBLIC_ARCHIVE=1`.

```bash
npm ci
npm run build:archive          # -> apps/web/out  (secret scan runs at the end)
npx serve apps/web/out -l 4310 # local preview
BASE=http://localhost:4310 node apps/web/scripts/archive-smoke.mjs --screens screenshots/archive
```

What the build does (`apps/web/scripts/build-archive.mjs`):

- Copies `apps/web/archive-data/` into `public/archive/` as frozen JSON. `archive-data/api/*.json` are the public GET responses captured from the live Fly app (`scripts/archive-capture.mjs`); `archive-data/attacks.json` holds one real gpt-4.1-mini run per attack preset (`packages/sim/src/scripts/archive-attacks.ts`). The attack tickets are merged into the frozen state so their traces are shareable pages.
- Moves `src/app/api` and `src/instrumentation.ts` aside for the build and restores them afterwards, then runs `next build` with `output: "export"`.
- Strips API keys from the build environment and fails if the output matches `sk-…`, `FlyV1` or `fm2_…`.

In archive mode the live call page shows the three recorded calls, `wow-call.mp4` and the dated latency numbers; attack mode replays the recorded runs; "break something" replays the recorded alert-and-rollback timeline in the browser; the scale spike, live release check, simulation clock and settings saves are disabled with the label "Archived demo: live AI disabled". Every page carries the archive banner and the fictional-company footer.

Vercel project settings (`vercel.json` at the repo root carries the same values):

| Setting | Value |
| --- | --- |
| Root directory | repository root (`.`) |
| Framework preset | Other |
| Install command | `npm ci` |
| Build command | `npm run build:archive` |
| Output directory | `apps/web/out` |
| Env | `NEXT_PUBLIC_ARCHIVE=1` (no secrets needed) |
