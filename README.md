# Aurant Haper Simulator

> **Archived (Nov 2026).** Active development has stopped. A static archive (no live AI) is built with `npm run build:archive`; see DEPLOY.md → "Static archive on Vercel".

Fiktiver bayerischer Heizungs- und Sanitärbetrieb in Weidenbruck am See (synthetische PLZ 000xx). Dient dazu, einen Lead-Qualifier- und Terminbucher-Agenten vorzuführen und unter Stress zu setzen. Alle Daten sind simuliert.

Live-Demo: <https://aurant-haper-sim.vercel.app/> (Fly.io, Region Frankfurt, rund um die Uhr). Dashboard: <https://aurant-haper-sim.vercel.app/app>. Deploy-Schritte: [DEPLOY.md](./DEPLOY.md).

- Plan / MVP: [docs/PLAN.md](./docs/PLAN.md)
- Architektur: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)
- Unternehmensbibel: [docs/COMPANY.md](./docs/COMPANY.md)
- Szenarien: [docs/SCENARIOS.md](./docs/SCENARIOS.md)
- Leitstand-Kennzahlen: [docs/DASHBOARD.md](./docs/DASHBOARD.md)
- Visual design: [docs/design/](./docs/design/)
- Hinweise für Agenten: [AGENTS.md](./AGENTS.md)
- Deploy: [DEPLOY.md](./DEPLOY.md)
- Kanonische Daten: [seed/company.json](./seed/company.json), [seed/scenarios.json](./seed/scenarios.json)
- v1 app: [apps/web](./apps/web) (Next.js 15) + [packages/sim](./packages/sim)
- Reference prototype (kept): [prototype/README.md](./prototype/README.md)

```bash
npm install
npm run dev
# http://127.0.0.1:3000  — clock runs in-process
# SCENARIOS=all npm run dev
# SCENARIOS=scn-012,scn-026 npm run dev
npm test
npm run build && npm start
npm run eval                 # 47-scenario harness (stub; or -- --provider openai)
npm run record-demo          # 1440×900 video to screenshots/demo.mp4 (app must be running)
# Production two-process: DATABASE_URL=… npm run worker
#                         DATABASE_URL=… AURANT_CLOCK=external npm start
```

Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.
