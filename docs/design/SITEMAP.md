# Sitemap — Aurant Haper Simulator

All routes are App Router paths in the Next.js app. There is no authentication in v1. The recorded demo is a local or privately hosted instance; nothing here should look like a login wall.

Locale: operator and marketing routes are `lang="en"`. `/world/*` is `lang="de"`. Query `?chrome=embedded` hides the marketing/app footer chrome inside the landing product frame (disclaimer remains in a 20px bar). Query `?seed=` is reserved for a numeric seed; default `20261116`.

`{COMPANY_NAME}` is always resolved from config. `{PRODUCT_NAME}` is the fixed product title **Aurant Haper Simulator** (does not change when the company name is swapped).

## Information architecture

```
Marketing (English)
├── /                         Product landing
├── /install                  AI Agent Install — talk to Alek
├── /how-it-works             Deep explanation (optional mid-funnel; linked from landing)
├── /legal/imprint            Product imprint (Alek / apsolut)
├── /legal/privacy            Product privacy (simulation; no real user accounts in v1)
└── /legal/disclaimer         Same footer sentence, expanded

Operator app (English)
├── /app                      Live dashboard (default after “Open the live dashboard”)
├── /app/feed                 Scenario feed (all events, filterable)
├── /app/inbox                Shared inbox (email + chat)
├── /app/inbox/[ticketId]     Conversation inspector
├── /app/traces/[actionId]    Agent action trace + grade
├── /app/crm                  Customers
├── /app/crm/[customerId]     Customer detail
├── /app/staff                Staff directory (read-only, 40 people)
├── /app/staff/[employeeId]   Staff detail (read-only)
├── /app/calendar             Appointments week view
├── /app/calendar/[appointmentId]  Same view, appointment panel open
├── /app/scenarios            Scenario library + Inject edge case
├── /app/simulation           Simulation controls (full page; clock also lives in the top bar)
├── /app/metrics              Euro model and assumptions
├── /app/settings             Settings index
├── /app/settings/company     Company config
├── /app/settings/llm         LLM provider
├── /app/settings/agents      Agent toggles (only lead qualifier is on)
└── /app/settings/appearance  Theme, motion, language of chrome (English only in v1)

Fictional company website (German)
├── /world                    Startseite
├── /world/leistungen         Leistungen overview
├── /world/leistungen/[slug]  Leistung detail (8 services)
├── /world/notdienst          Notdienst
├── /world/ueber-uns          Unternehmen (fictional)
├── /world/kontakt            Kontakt + form + chat widget
├── /world/impressum          Impressum (fictional)
└── /world/datenschutz        Datenschutz (fictional; states data is simulated)

Utility
├── /404                      English 404 (marketing/app typography)
├── /world/404                German 404 (same component, world theme; rewrite)
└── /error                    Global error boundary
```

Redirects:
- `/dashboard` → `/app`
- `/demo` → `/app?tour=demo`
- `/firma`, `/de` → `/world`
- `/app/tickets` → `/app/inbox`
- `/app/roi` → `/app/metrics`

## Shells

### MarketingShell
Top nav 70px: wordmark “Aurant Haper Simulator” (left), links How it works, Live dashboard, AI Agent Install, button **Open the live dashboard →**. Footer: 5 columns with orange labels, outlined product name, newsletter is **not** used (no list in v1). Disclaimer bar at the very bottom.

### AppShell
64px left nav + 52px top bar (sim clock, play/pause, speed, seed, command palette hint) + 36px sticky disclaimer footer. Nav items in order:

1. Dashboard → `/app`
2. Live feed → `/app/feed`
3. Inbox → `/app/inbox` (badge = open tickets)
4. Calendar → `/app/calendar` (badge = bookings this week)
5. Customers → `/app/crm`
6. Scenarios → `/app/scenarios`
7. Metrics → `/app/metrics`
8. Simulation → `/app/simulation`
9. Settings → `/app/settings`

Staff is reached from Customers (“40 staff”) and Settings, not a primary nav item.

A “View company site” text button in the top bar opens `/world` in a new tab.

### WorldShell
16px petrol utility bar: “Notdienst (Bestandskunden) 04500 90 40 00” + “Mo–Do 07:30–17:00 · Fr 07:30–16:00 · Sa nach Vereinbarung”. Main header white/plaster: wordmark `{COMPANY_NAME}`, links Leistungen, Notdienst, Über uns, Kontakt, copper button **Termin anfragen**. Chat widget on every `/world` page except impressum/datenschutz (still allowed, but default-collapsed). Petrol footer + disclaimer.

## Route table

| Path | Name | Lang | Shell | Auth | Primary CTA | Notes |
|---|---|---|---|---|---|---|
| `/` | Landing | en | Marketing | no | Open the live dashboard → | Hero + specimen + personas + grade + euros + install close |
| `/install` | AI Agent Install | en | Marketing | no | Send the message | Contact form for Alek |
| `/how-it-works` | How it works | en | Marketing | no | Open the live dashboard → | Clock, tools, grader, formula |
| `/legal/imprint` | Imprint | en | Marketing | no | — | Product operator, not the fictional GmbH |
| `/legal/privacy` | Privacy | en | Marketing | no | — | No accounts in v1 |
| `/legal/disclaimer` | Disclaimer | en | Marketing | no | — | Expands the footer sentence |
| `/app` | Dashboard | en | App | no | Play / Inject edge case | Video home |
| `/app/feed` | Scenario feed | en | App | no | Open event | Full-width list |
| `/app/inbox` | Inbox | en | App | no | Open ticket | 3-pane when a ticket is selected |
| `/app/inbox/[ticketId]` | Conversation inspector | en | App | no | Open trace | Thread + grade rail |
| `/app/traces/[actionId]` | Trace + grade | en | App | no | Back to ticket | Tool calls, expected vs actual |
| `/app/crm` | Customers | en | App | no | Open customer | 200 rows, filters |
| `/app/crm/[customerId]` | Customer detail | en | App | no | Open tickets / book (read-only in v1 for humans) | Humans do not book in the demo; bookings are agent-written |
| `/app/staff` | Staff | en | App | no | Open employee | Read-only |
| `/app/staff/[employeeId]` | Staff detail | en | App | no | — | Read-only |
| `/app/calendar` | Calendar | en | App | no | Open appointment | Default week of 16 Nov 2026 |
| `/app/calendar/[appointmentId]` | Appointment | en | App | no | Open customer / ticket | Side panel |
| `/app/scenarios` | Scenario library | en | App | no | Inject this case | Includes edge-case panel |
| `/app/simulation` | Simulation controls | en | App | no | Play / Reset seed… | Full controls + seed |
| `/app/metrics` | Metrics & assumptions | en | App | no | Copy formula | Honest euro model |
| `/app/settings` | Settings | en | App | no | — | Index of groups |
| `/app/settings/company` | Company config | en | App | no | Save company | Name, hours, catchment, rates |
| `/app/settings/llm` | LLM provider | en | App | no | Save provider | Stub default |
| `/app/settings/agents` | Agents | en | App | no | — | Only lead qualifier enabled |
| `/app/settings/appearance` | Appearance | en | App | no | Save appearance | Theme, reduced motion |
| `/world` | Startseite | de | World | no | Jetzt anrufen / Chat öffnen | Fictional site |
| `/world/leistungen` | Leistungen | de | World | no | Leistung ansehen | 8 services |
| `/world/leistungen/[slug]` | Leistung | de | World | no | Termin anfragen | Price, duration, notes |
| `/world/notdienst` | Notdienst | de | World | no | Notdienst anrufen | Rules, Zuschlag |
| `/world/ueber-uns` | Über uns | de | World | no | Kontakt | 40 staff, no real faces |
| `/world/kontakt` | Kontakt | de | World | no | Nachricht senden | Form + hours + map placeholder + chat |
| `/world/impressum` | Impressum | de | World | no | — | Fictional, plus disclaimer |
| `/world/datenschutz` | Datenschutz | de | World | no | — | States all data is simulated |
| `/404` | Not found | en | Marketing or App (detected) | no | Go to the dashboard | — |
| `/error` | Error | en | Minimal | no | Retry / Go to the dashboard | — |

Service slugs (locked, from prototype services):
`beratung-waermepumpe`, `wartung-gas-oel`, `wartung-waermepumpe`, `stoerung`, `notdienst`, `bad-beratung`, `rohrreinigung`, `therme-austausch`.

## Out of sitemap in v1

No `/login`, `/signup`, `/billing`, `/blog`, `/careers`, `/phone`, `/invoices`, `/voice`. Links to Phase 2/3 on the landing and Settings/Agents are copy-only, not routes that pretend to work.
