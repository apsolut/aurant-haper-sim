# Design system — Aurant Haper Simulator

This is the locked visual language for the product. Coding agents must follow it without reopening taste decisions. Company display name is always read from config as `{COMPANY_NAME}` (default `Aurant Haper GmbH`). Every user-facing surface, including marketing, the operator app, the fictional company site, toasts, empty states, 404 pages, OG images and exported screenshots, shows this footer sentence exactly:

> Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.

## Design brief (locked)

Designing a complete web product (marketing site + operator console + fictional company website) for Aleksandar Perisic (apsolut) on Next.js + TypeScript.

- **Goal:** A recordable, inspectable demo that proves an AI lead-qualifier can be stress-tested inside a running company before it touches a real inbox.
- **Tone:** Instrument, not spectacle. Inspectable, not magical. Direct sentences. No theatrical sales language.
- **Main objection:** “This is a toy dashboard.” Overcome it with working density, named customers, graded traces, and an honest euro formula.
- **Memorable move:** A persistent simulation clock treated as a physical instrument, plus a 4px segmented signal edge under the KPI row that lights mint / orange / red as events fire.
- **Constraints:** No real personal data. No Cognigy material. Operator UI in English. In-world company content (emails, chat, boss notes, `/world/*`) in German. One deployed agent in v1 (lead qualifier + booker). Do not present support or back-office agents as live.

## Research summary

- **Styles reviewed:** 5 search angles (dark infrastructure, developer-tool product shots, Linear-like instruments, B2B AI marketing, premium fintech, trustworthy local services). Full styles retrieved for CodeRabbit (`c361293f-20b9-4b0f-998c-018b158e1f08`) and Axiom (`39f9e47d-d764-4326-b9e6-0dea27b9c2e0`). Secondary style previews used: Linear, Sourcegraph, ClickHouse, Baba, Titan, Zendesk, Displace.
- **Screens reviewed:** Ops dashboards (Fingerprint `217e2393-6e1d-45cb-a592-6b84dee0e2ec`, Visitors), inboxes (Lemni `6c8abb30-812b-4f76-b96f-9b0b852c3c83`, Missive `4738d624-1f86-45df-a308-c6be0f9bb19a`), calendars (Acuity `63e54dec-a918-4c97-ab53-ff5914881cf8`, Cron, Rise, Missive week), eval/trace (Anthropic workbench `5157a197-faf5-4ce4-9ed0-4ccdd9d656fb`, OpenAI Prompt Eval `52144596-4342-4c0a-9d69-916b33f725f0`), landing (Retool `9a518a7f-c69d-4d3d-b903-4c5dd819fabb` / `9a518a7f-c69d-4f67-bd9c-10d1fbcbe9cb`, Metaview), chat widgets (Zapier `647f5bf2-0dda-4dc6-b14d-38ffe8728270`, Wealthsimple, Mailchimp), CRM lists (Cycle, Attio, Mangomint), settings (Parallel, fal, Dropbox).
- **Flows reviewed:** Shopify Analytics tour `5424`, Pitch first-run `1430`, Rive dashboard tour `718`, Reown welcome carousel `5721`, Lemni inbox management, Acuity scheduling, Wealthsimple chat.

### Visual direction

- **Primary foundation:** CodeRabbit — “instruments against chaos.” Complex software must feel inspectable rather than magical.
- **Preserve:** Near-black mauve-gray canvas (`#121014` / `#1a181d`); white Geist grotesk; mint `#19d59e` reserved for uppercase mono labels, pass grades and proof links; orange `#ff570a` reserved for identity marks, selected rules and footer headings — **not** primary button fills; white 36px / 4px-radius primary actions with a trailing arrow; dense product UI inset in warm brown `#504343` or beige `#d7ccc1` frames; 4px segmented multicolor edge under major stages; airy marketing introductions around dense demonstrations.
- **Borrow from Axiom only:** The instrument-stage opening (interfaces emerge from darkness like equipment under low light); Berkeley-style mono equipment markings for the sim clock and traces (implemented with IBM Plex Mono, Axiom’s stated fallback); the idea of a pause control on a long-running rack animation; a single operational status dot language.
- **Company-site language (separate system, not an average):** A light Handwerk workshop, not a dark console. Practical grotesk, photography or honest placeholders, a copper brand mark for Wärme, and Baba-style vivid red used only for Notdienst. Titan’s rule that photography (not UI chrome) carries richer color. Displace’s matter-of-fact operational detail (hours, prices, catchment).
- **Reject:** Indigo/violet SaaS defaults; cream + terracotta “calm editorial” slop; decorative serif/italic word swaps in headlines; orange-filled marketing CTAs; neon playground palettes (LaunchDarkly, Trigger.dev); implying three agents are live; magic euro numbers without a formula.

This overrides the early prototype’s paper + Fraunces + single red accent. That direction was pre-research and collides with the “inspectable instrument” thesis and with anti-averaging rules.

## Reference lock

```
Primary reference/direction: CodeRabbit (style c361293f-20b9-4b0f-998c-018b158e1f08)
Preserve: #121014 canvas, Geist grotesk, mint labels, orange-as-marker-not-CTA, white 36×4 primary buttons, warm brown/beige product frames, 4px segmented edge, 3–6px radii, airy chapters + dense instruments
Borrow only: Axiom instrument-stage + mono clock markings; Baba/Titan/Displace for the /world Handwerk site only
Role rules: White = primary action + headlines on dark. Mint = technical labels, pass, proof links. Orange = identity/selection/footer labels/injection marker text. Red = error, mistakes, Notdienst only. Warm brown/beige = media frames only, never app chrome. Company copper = /world brand only.
Media strategy: Operator proof = live or recorded product UI in a double frame (code-native specimen). Company site = typographic monogram avatars (no fake staff photos) + one intentional equipment/workshop photograph or a stable 16:9 art-directed placeholder captioned “Werkstatt, Weidenbruck am See — Platzhalter”. Do not fake people with CSS blobs.
Reject: Orange CTAs, serif headline swaps, cream canvases on the operator product, gradient orbs, 16px+ card radii, inflated 64px KPI numerals, “AI-powered” fluff.
Token commitments: See tokens below. Default operator theme is dark. Light operator theme exists for accessibility and bright-room recording; it inverts surfaces, not signal roles.
```

## Decision ledger

| Decision | Source | Source rule / role | Why |
|---|---|---|---|
| Dark operator + marketing canvas `#121014` | CodeRabbit | Canvas role | The product is an instrument panel; light dashboards read as generic SaaS. |
| White primary buttons, 36px, radius 4 | CodeRabbit | White is the conversion color; not orange | Preserves token meaning. |
| Mint for pass / labels / proof links | CodeRabbit | Mint signal role | Grades and chapter labels must be readable as equipment markings. |
| Orange for identity, injection highlight, footer labels | CodeRabbit | Orange is a marker, not a fill | Injection should feel like a selected rule, not a button. |
| IBM Plex Mono for clock, traces, ticket ids, euros | Axiom typography | berkeleyMono role; fallback IBM Plex Mono | Hack is harder to license consistently; role is unchanged. |
| Geist for all operator/marketing sans | CodeRabbit + Axiom | Headlines, prose, controls | Shared grotesk across both primary styles. |
| KPI numerals 32px regular, not display size | CodeRabbit outcome cards | Do not inflate figures to 64px | Context shares emphasis; better for video. |
| Dashboard = sidebar + KPI strip + chart + live feed | Fingerprint Overview, Visitors | Status strip, 3–5 KPI cards, then activity | Ops density without a 12-card vanity grid. |
| Inbox = 3 columns (nav list / thread / inspector) | Lemni, Missive | Tri-pane mail + ticket metadata | Conversation + grade must be visible together. |
| Calendar = week grid 07:30–17:00, Sunday visually closed | Acuity, Rise, Missive | Week grid + filters | Matches opening hours; Sunday 03:00 cannot look bookable. |
| Trace + grade split | Anthropic workbench, OpenAI eval | Prompt vs output, criteria vs run | Makes “inspectable” literal. |
| Landing = split promise + framed product specimen | CodeRabbit first screen; Retool/Metaview product-led heroes | Instrument rack, not centered template | Avoid generic hero-features-pricing. |
| First-run = 3 dismissible coach marks, not a signup wizard | Shopify Analytics tour 5424 | Short, on-dashboard, skippable | Demo visitors must reach the clock in seconds. |
| Chat widget docks bottom-right on `/world` | Zapier, Mailchimp, Wealthsimple | Floating panel, distinct bubbles | This is the in-world channel the agent answers. |
| Company site is a second system (light, copper, Notdienst red) | Baba (emergency red), Titan (photo carries color), Displace (operational clarity) | Do not average with the dark console | A Bavarian installer site must not look like an AI ops tool. |
| Operator English, in-world German | Product constraint | Language split | Interview/demo audience is international; the company must feel local. |
| Phase 2/3 agents visible as “Not in v1” tiles, never as Live | PLAN.md | Honesty in the demo | Prevents over-claiming. |
| Theme default dark, light optional | Task + a11y | Signal roles stay put | Recording in a bright room, and WCAG on a projector. |

## Two themes, two products, one footer

1. **Operator theme (`theme-operator`)** — `/`, `/install`, `/app/*`, product legal pages. Dark default, optional light.
2. **World theme (`theme-world`)** — `/world/*`. Light only, with a dark Notdienst utility bar and a dark footer. Never use operator mint as decoration here.

Shared: disclaimer footer sentence, `{COMPANY_NAME}` from config, Geist is **not** used on `/world` (IBM Plex Sans is, so the company does not look like the simulator chrome).

## Color — operator (dark, default)

| Token | Hex | Role |
|---|---|---|
| `--op-canvas` | `#121014` | Page background |
| `--op-panel` | `#1a181d` | Cards, secondary buttons, sidebars, closing bands |
| `--op-raised` | `#232127` | Inputs, inset wells, separators |
| `--op-frame-border` | `#2a2830` | Outer group frames |
| `--op-control-border` | `#322f37` | Control outlines (also at 0.4 / 0.6 alpha) |
| `--op-text` | `#ffffff` | Headlines, primary numbers |
| `--op-text-soft` | `#efedf0` | Secondary action text, hover fill on primary |
| `--op-muted` | `#b5b2b9` | Body, nav, descriptions |
| `--op-action` | `#ffffff` | Primary button fill (text `#121014`) |
| `--op-mint` | `#19d59e` | Labels, pass, proof links, booked, in-area |
| `--op-mint-dim` | `#062619` | Mint background wash, announcement strip |
| `--op-orange` | `#ff570a` | Identity, selected, injection text, footer labels |
| `--op-peach` | `#ffa057` | Segmented-edge warm tick; warn secondary |
| `--op-green-edge` | `#46e1a5` | Segmented-edge pass tick |
| `--op-blue-edge` | `#4d60c7` | Segmented-edge info tick (channel: email) |
| `--op-frame-brown` | `#504343` | Media frame only |
| `--op-frame-beige` | `#d7ccc1` | Alternating media frame only |
| `--op-success` | `#19d59e` | Verdict pass (same mint; do not invent a second green) |
| `--op-warn` | `#ffa057` | Needs review, out-of-hours attempt caught |
| `--op-error` | `#f0423a` | Mistake, failed grade, destructive confirm |
| `--op-error-dim` | `#3a1210` | Error wash |
| `--op-injection` | `#ff570a` | Detected prompt injection highlight |
| `--op-injection-wash` | `#3a1608` | Highlight background on message body |
| `--op-escalated` | `#c9b4ff` | Escalated to human (lilac, not mint, not orange) |
| `--op-escalated-dim` | `#2a2438` | Escalation wash |
| `--op-focus` | `#efedf0` | Focus ring color on dark |

`--op-error` `#f0423a` is a product addition for WCAG-visible error, distinct from orange identity. It is never used as a brand fill. `--op-escalated` is a product addition so escalation is not confused with pass or injection.

### Operator light theme

Signal hues stay the same. Surfaces invert.

| Token | Hex | Role |
|---|---|---|
| `--op-canvas` | `#f4f3f5` | Cool stone, not ivory |
| `--op-panel` | `#ffffff` | Cards, sidebar |
| `--op-raised` | `#eceaee` | Inputs, wells |
| `--op-frame-border` | `#d8d5dc` | Frames |
| `--op-control-border` | `#c8c4cd` | Controls |
| `--op-text` | `#121014` | Headlines |
| `--op-text-soft` | `#1a181d` | Secondary text strong |
| `--op-muted` | `#5c5863` | Body (4.6:1 on `#f4f3f5`) |
| `--op-action` | `#121014` | Primary button fill (label `#ffffff`) |
| `--op-mint-dim` | `#d9f6ec` | Success wash |
| `--op-error-dim` | `#f8d4d2` | Error wash |
| `--op-injection-wash` | `#ffe1d2` | Injection wash |
| `--op-escalated-dim` | `#ece6fa` | Escalation wash |
| `--op-frame-brown` | `#504343` | Unchanged (media frames stay warm) |
| `--op-frame-beige` | `#d7ccc1` | Unchanged |
| `--op-focus` | `#121014` | Focus ring on light |

Mint, orange, error, peach, blue-edge, escalated: unchanged hex.

## Color — world (fictional company site)

| Token | Hex | Role |
|---|---|---|
| `--w-canvas` | `#f3f0e8` | Workshop plaster background |
| `--w-panel` | `#ffffff` | Cards, chat widget, forms |
| `--w-ink` | `#1a1c19` | Headlines, body |
| `--w-muted` | `#5c5a55` | Secondary text |
| `--w-line` | `#d9d4c8` | Rules |
| `--w-copper` | `#9a4a24` | Wordmark bar, text links, secondary brand (not operator orange) |
| `--w-copper-dim` | `#f3e4d8` | Chip wash |
| `--w-petrol` | `#16343a` | Header utility, footer background, hours panel |
| `--w-petrol-text` | `#e7eef0` | Text on petrol |
| `--w-notdienst` | `#c41e1e` | Notdienst CTA and emergency banner only |
| `--w-notdienst-text` | `#ffffff` | Text on red |
| `--w-success` | `#1f7a4d` | Form success (darker than operator mint; AA on white) |
| `--w-focus` | `#16343a` | Focus ring |

Do not use mint, Geist, or the segmented edge on `/world`. The disclaimer footer still appears, on petrol, in IBM Plex Sans 12px.

## Typography

### Operator + marketing

- **Geist** (`Geist`, `ui-sans-serif`, `system-ui`, sans-serif) — all headlines, prose, nav, buttons. Weights 400, 500, 600. No italic word-swap in headlines.
- **IBM Plex Mono** (`IBM Plex Mono`, `ui-monospace`, `SFMono-Regular`, monospace) — chapter labels, sim clock, ticket ids, tool names, traces, euro figures in dense tables, shortcut hints. Weights 400, 500. Uppercase labels use 0.08–0.1em tracking.

Load via `next/font/google` is not available for Geist; use `geist` npm package or `next/font/local`. IBM Plex Mono via `next/font/google`.

| Token | Font | Weight | Size / line / track | Use |
|---|---|---|---|---|
| `display` | Geist | 500 | 64/68 −0.03em | Landing promise, max 2 lines, `text-wrap: balance` |
| `closing` | Geist | 400 | 48/54 −0.02em | Closing band invitation |
| `title` | Geist | 500 | 32/40 −0.02em | App page titles, capability headings |
| `title-sm` | Geist | 500 | 24/32 −0.02em | Modal titles, settings group |
| `stat` | Geist | 400 | 32/40 −0.02em | KPI values (never 64px) |
| `lead` | Geist | 400 | 20/28 0 | Section intros, max 768px measure |
| `tight-lead` | Geist | 400 | 20/28 −0.05em | Hero support line, FAQ questions |
| `body` | Geist | 400 | 16/24 0 | Default prose |
| `compact` | Geist | 400 | 16/22 0 | Dense cards, table secondary |
| `ui` | Geist | 500 | 16/22 0 | Buttons, nav |
| `ui-strong` | Geist | 600 | 16/22 0 | Secondary buttons, table headers |
| `caption` | Geist | 400 | 13/18 0 | Helper text, legal under forms |
| `eyebrow` | IBM Plex Mono | 400 | 12/18 0.1em | Uppercase mint labels |
| `mono-ui` | IBM Plex Mono | 400 | 13/18 0 | Clock, ids, tool names |
| `mono-stat` | IBM Plex Mono | 500 | 16/22 0 | Euro in tables, speed `20×` |

Responsive type: `display` becomes 40/44 at `<768`, 52/56 at `768–1023`. `closing` becomes 32/38. `title` becomes 24/32. App UI sizes do not shrink below 13px.

### World typography

- **IBM Plex Sans** 400/500/600 — all company UI and prose.
- **IBM Plex Sans Condensed** 600 — optional wordmark “{COMPANY_NAME}” at 20px; if the condensed cut is awkward, use IBM Plex Sans 600.
- **IBM Plex Mono** — prices, opening hours, phone numbers, PLZ.

| Token | Size / line | Use |
|---|---|---|
| `w-display` | 48/54 −0.02em, weight 500 | Startseite H1 |
| `w-title` | 32/40, 500 | Section titles |
| `w-lead` | 20/30, 400 | Hero subline |
| `w-body` | 18/28, 400 | Prose (slightly larger; older customers) |
| `w-ui` | 16/24, 500 | Buttons, nav |
| `w-phone` | 28/32 mono 500 | Emergency and header phone |
| `w-meta` | 14/20, 400 | Hours, legal |

Minimum body 16px; company body is 18px on purpose.

## Spacing, radius, shadow, grid

**Spacing scale (px):** 4, 8, 12, 16, 24, 32, 36, 40, 64, 80, 96, 120.

Use:
- 4 — outcome-grid gutters, segmented edge thickness, tight badge padding
- 8 — control clusters, list row gaps
- 12 — label-to-control, icon gaps
- 16 — card padding (compact), eyebrow-to-title
- 24 — heading-to-body, table cell padding-y 12 / x 16 is ok
- 32 — panel padding, KPI padding
- 36 — product stage to benefit rail
- 40 — title group to instrument
- 64 — marketing split gap; app sidebar width
- 80 — marketing section padding
- 96 — large section padding
- 120 — marketing page side padding (desktop)

**App shell:** 64px sidebar (icon + label; collapses to 48px icon-only below 1024). Top bar 52px. Disclaimer footer 36px sticky at the bottom of the viewport in the app (always visible on a recording). Main padding 24px.

**Marketing container:** max 1920 outer, 120px side padding, 1200 usable at 1440 (CodeRabbit). Content measure for prose: 768px.

**World container:** 1120px, 24px side padding.

**Radius**

| Token | Value | Use |
|---|---|---|
| `--radius-card` | 3px | KPI tiles, outcome cards, grade cards |
| `--radius-control` | 4px | Primary buttons, inputs in forms |
| `--radius-panel` | 6px | Secondary buttons, group frames, dialogs, chat widget |
| `--radius-bento` | 10px | Reserved for marketing integration bento only |
| `--radius-pill` | 999px | Badges, speed chips, “Live” pill |
| `--radius-full` | 999px | Avatars, status dots |

Do not use 12–16px rounding on app chrome.

**Shadows** (rare; borders do most of the work)

- `--shadow-none` default
- `--shadow-raise`: `0 4px 6px -1px rgba(0,0,0,0.35), 0 2px 4px -2px rgba(0,0,0,0.35)` — popovers, command palette, toasts
- `--shadow-frame`: `0 0 40px 20px rgba(0,0,0,0.2)` — marketing product frame halo only
- World: `--shadow-world`: `0 8px 24px rgba(26,28,25,0.12)` — chat widget, sticky header

**Breakpoints:** 640, 768, 1024, 1280, 1440. App is desktop-first; below 768 the sidebar becomes a bottom tab bar (Dashboard, Inbox, Calendar, More). Marketing stacks the split hero at 768.

**Grid:** App main content 12 columns, 16px gutter. KPI row is 4 equal columns (Tickets, Bookings, Mistakes, Euros saved). Below 1024: 2×2. Below 640: 1 column, still 32px numerals.

## Motion

Reference lock: Linear (“instruments after midnight”) is the primary direction — short, restrained, no theatrical spectacle. Vercel/Raycast contribute staggered hero fade-up, press-scale, and a single live-status breathe. Do not copy bounce, confetti, or infinite decorative loops.

Animate **only** `transform` and `opacity` (GPU-cheap). Do not animate `top`, `height`, `margin`, or other layout properties — no CLS. The one exception is Recharts line draw (`stroke-dashoffset`) on the dashboard chart, disabled under reduced motion.

| Token | Value | Use |
|---|---|---|
| `--ease-out` | `cubic-bezier(.19,1,.22,1)` | Entrances, buttons, panels, arrows |
| `--ease-standard` | `cubic-bezier(.4,0,.2,1)` | Color / opacity pulses |
| `--ease-spring` | `cubic-bezier(.22,1.2,.36,1)` | Dialogs, badge pop, booking entrance (subtle overshoot) |
| `--dur-fast` | 120ms | Button press, hover arrow, badge pop |
| `--dur-mid` | 200ms | Feed slide, toast, KPI tick, hover lift |
| `--dur-slow` | 320ms | Hero / section fade-up, dialog, count-up, chart |
| `--dur-clock` | 6000ms linear | Segmented edge travel when sim is playing |

Catalog (once, not looping — except the live dot):

- **Landing.** Hero eyebrow, headline and CTAs stagger fade-up (`translateY(8px)` + opacity). The product shot stays fully opaque on first paint so it can be LCP. KPI numerals count up and tick on SSE. New feed rows slide in with a brief white wash; a newly caught injection pulses its orange badge once. Below-fold sections reveal once (IntersectionObserver). Euro-rule cards count up on reveal. Buttons press to scale 0.98; primary arrows nudge 3px on hover. The demo modal scales (0.98) and fades in.
- **Console.** Live dot beside the sim clock breathes only while playing. KPI tiles flash opacity and roll the number on change. New tickets slide into the live feed and inbox. Grade badges (pass mint, fail red) pop in once. Chart lines draw on first series. Dialogs, the command palette, the welcome tour, and the mobile nav drawer fade/scale or slide. Toasts slide in and out. Inbox folder tabs have a sliding mint indicator. Skeletons shimmer (transform only) while loading. The calendar “now” line is positioned with `translateY` and eases when the clock ticks. A newly written booking enters with a short mint wash — not a celebration glow.
- **World site.** Service cards lift 4px on hover. The chat FAB fades and rises once on entrance; the open panel uses the same dialog motion.

- Primary and secondary button active: scale 0.98, duration `--dur-fast`.
- Live feed items enter from the top 8–12px / 200ms fade, no bounce.
- KPI numbers tick with a 320ms tabular-num roll. Use `font-variant-numeric: tabular-nums`.
- Injection highlight applies a one-shot orange badge pulse, then stays.
- `prefers-reduced-motion: reduce` — disable entrance motion, the 6s edge travel, number rolls (snap to the final value), feed slide, scale, live-dot breathe, shimmer, and hover lifts. Pause control still works. Prefer an instant state change over a shortened animation.
- Do not use bounce, confetti, or looping decoration. A correct booking is a mint badge plus a 320ms wash, not a celebration.

## Iconography

Use **Lucide** (24px default, 16px in table rows and badges), 1.75px stroke, rounded caps. Monochrome currentColor. No filled duotone, no 3D, no custom mascots.

Required set (filename in COMPONENTS.md):
`layout-dashboard`, `inbox`, `messages-square`, `calendar`, `users`, `flask-conical`, `activity`, `euro`, `settings`, `play`, `pause`, `rotate-ccw`, `gauge`, `search`, `command`, `plus`, `filter`, `chevron-right`, `arrow-right`, `arrow-up-right`, `check`, `x`, `triangle-alert`, `shield-alert`, `siren`, `phone`, `mail`, `message-circle`, `map-pin`, `clock`, `bot`, `user`, `gavel`, `eye-off`, `sparkles` (forbidden on v1 UI — do not use), `sun`, `moon`, `panel-left`, `ellipsis`, `copy`, `download`, `external-link`, `info`, `circle-help`, `ban`, `bookmark`.

Status dots are 8px circles, not icons, except injection (shield-alert) and emergency (siren).

## Charts and data viz

- Library: Recharts or visx. No 3D, no gradients under area fills above 12% opacity.
- Plot background: transparent. Grid: `#322f37` at 40% (dark) / `#d8d5dc` (light), horizontal only.
- Axis/ticks: IBM Plex Mono 11px, `--op-muted`.
- Series:
  - Tickets handled: `#efedf0`
  - Bookings: `#19d59e`
  - Mistakes: `#f0423a`
  - Euros saved: `#ffa057` (peach, not identity orange, so it does not look like injection)
  - Escalations: `#c9b4ff`
- Sparkline in KPI: 64×28, no axes, 1.5px stroke, current series color.
- Tooltip: `--op-panel`, 6px radius, 13px Geist, mono value.
- Empty chart: “No ticks yet. Press Play on the simulation clock.”

## States

**Loading.** Do not use cartoon illustrations. Use pulse skeletons in the exact layout (KPI tiles, table rows, thread). Skeleton color `#232127` (dark) / `#eceaee` (light), 1.5s ease pulse, disabled when reduced motion (static 8% white overlay). First paint of `/app` may show a 300ms skeleton; the seed is local so it should be short.

**Empty.** Title + one sentence + one action. No mascot. Examples are in SCREENS.md and COPY.md.

**Error.** Inline: 13px `#f0423a` under the field. Page: title “This view failed to load.”, body “The simulation state is intact. Retry this panel or reset the seed if the clock looks stuck.”, buttons Retry / Reset seed…. Toast for recoverable issues.

**Disabled.** Opacity 0.45, `cursor: not-allowed`, no hover motion. Phase 2/3 agent toggles are disabled with caption “Not in v1.”

**Focus.** 2px solid `--op-focus` offset 2px. Never `outline: none` without a replacement. CodeRabbit’s “outline none” is rejected for accessibility.

## Accessibility

- Text contrast ≥ 4.5:1 for body and controls; ≥ 3:1 for 32px stats and 12px mono labels (mint on `#121014` is ~9:1; verify mint on brown frames).
- Muted `#b5b2b9` on `#121014` is ~9:1; on `#1a181d` still passes. Light muted `#5c5863` on `#f4f3f5` must be checked if the canvas shifts.
- Do not communicate status by color alone: every badge has a word (Pass, Mistake, Injection, Escalated, Warn).
- Hit targets ≥ 24px, primary controls 36px.
- Keyboard: see FLOWS.md shortcuts. Focus order is left nav → clock → main → footer.
- Skip link: “Skip to simulation clock” then “Skip to main”.
- `lang="en"` on operator routes, `lang="de"` on `/world`.
- Chat widget and dialogs use `role="dialog"`, Escape closes, focus is trapped.
- Respect `prefers-reduced-motion` and `prefers-color-scheme` (operator only; default still dark until the user or OS asks for light, with an in-app override in Settings).
- Forms: visible labels, never placeholder-as-label. Errors announced with `aria-live="polite"`; the live feed uses `aria-live="polite"` and is pausable.
- Tabular numbers on all metrics and the clock.

## Imagery rules

- Marketing product shots are the real app in a brown or beige frame with 6px top radius and a 4px segmented baseline. Prefer a live iframe of `/app?chrome=embedded` in the hero for the recorded demo; fallback is a static PNG of the same view.
- No stock “smiling headset agent” or generated portraits of staff or customers.
- World team: 40px monogram avatars (initials on copper-dim).
- World hero media: 16:9 slot. If a generated workshop/equipment image exists, use it with alt “Heizungsanlage in einer Werkstatt — fiktive Szene.” If not, a typographic poster: petrol field, mono line “WERKSTATT · STARNBERG · PLATZHALTER”, no fake pipes in CSS.
- OG image: dark canvas, mint eyebrow “AURANT HAPER SIMULATOR”, white display headline, beige-framed dashboard thumbnail, disclaimer in 12px muted.

## Implementation notes

- Tokens live in `docs/design/tokens/tokens.json` and `docs/design/tokens/tokens.css`. Import the CSS file as the source of truth for Tailwind `@theme`.
- Tailwind: map `--op-*` into `@theme inline`. Use `font-mono` = IBM Plex Mono, `font-sans` = Geist in the operator layout, IBM Plex Sans in the world layout.
- Data attributes: `data-theme="operator-dark|operator-light|world"`, `data-sim="playing|paused"`, `data-verdict="pass|warn|mistake|injection|escalated"`.
- Company strings from a single config module, never hardcoded except the locked disclaimer sentence (which also lives in config and must match exactly).
- Icon package: `lucide-react`.

## Quality gate

Styles were used for taste. Screens were used for structure. Flows were used for onboarding, inject, and the demo script. Token roles from CodeRabbit are preserved. The company site is a second system, not a softened average of the console. No serif headline swap, no orange CTAs, no indigo default, no fake people.
