# Component inventory — Aurant Haper Simulator

Implementation notes are binding. Variants and states are exhaustive for v1. Tokens come from DESIGN_SYSTEM.md and `tokens/tokens.css`. Icons are Lucide, 16 or 24, stroke 1.75.

All interactive components are keyboard reachable, with a visible 2px focus ring (`--op-focus` or `--w-focus`). `prefers-reduced-motion` disables travel and scale.

---

## Button

**Props:** `variant: primary | secondary | ghost | destructive | notdienst`, `size: md | sm`, `iconRight?: LucideIcon` (primary defaults to `arrow-right`), `disabled`, `loading`, `type`, `href?`, `onClick`, `children` (exact label from the screen spec).

| Variant | Surface | Text | Radius | Height | Notes |
|---|---|---|---|---|---|
| primary | `--op-action` | `--op-action-text` | 4 | 36 | White on dark, ink on light. Arrow 16px. Hover: soft white / 8% black. Active scale 0.98. 150ms `--ease-out`. |
| secondary | `--op-panel` | `--op-text-soft` | 6 | 36 | 1px `--op-control-border`. Hover: 6% black wash, lighter border. |
| ghost | transparent | `--op-muted` | 6 | 36 | Hover text `--op-text`, 5% wash. Used for `View company site`, `⌘K`. |
| destructive | `--op-error-dim` | `--op-error` | 4 | 36 | Border `--op-error` 40%. Confirm dialogs only. |
| notdienst | `--w-notdienst` | `#fff` | 4 | 44 | World theme only. Never on operator routes. |

`sm`: height 28, type 13px, padding 0 10. Use in tables only.

Loading: spinner 14px, label stays, `aria-busy`. Disabled: 0.45 opacity, no hover, `aria-disabled`.

Do not add an orange-filled variant.

---

## Badge

**Props:** `tone: neutral | channel-email | channel-chat | channel-system | pass | warn | mistake | injection | escalated | live | not-in-v1 | severity-mid | severity-high | severity-critical | area-in | area-out | new`, `children`.

Pill radius, 11px IBM Plex Mono (or 11px Geist for `Live` / `Not in v1`), padding 2px 8px, uppercase tracking 0.06em except `Live` and `Not in v1` (sentence case).

| Tone | Background | Text | Default label |
|---|---|---|---|
| channel-email | `--op-blue-edge` 20% | `#c5ccf4` (light: `#2a3a8c`) | `Email` |
| channel-chat | `--op-mint-dim` | `--op-mint` (light: `#0f7a5c`) | `Chat` |
| channel-system | `--op-raised` | `--op-muted` | `System` |
| pass | `--op-mint-dim` | `--op-success` | `Pass` |
| warn | `#3a2a14` (light: `#fde8d2`) | `--op-warn` | `Warn` |
| mistake | `--op-error-dim` | `--op-error` | `Mistake` |
| injection | `--op-injection-wash` | `--op-injection` | `Injection` |
| escalated | `--op-escalated-dim` | `--op-escalated` | `Escalated` |
| live | `--op-mint-dim` | `--op-mint` | `Live` |
| not-in-v1 | `--op-raised` | `--op-muted` | `Not in v1` |
| severity-mid | `--op-raised` | `--op-muted` | `Mid` |
| severity-high | warn colors | | `High` |
| severity-critical | mistake colors | | `Critical` |
| area-in | mint | | `In catchment` |
| area-out | warn | | `Outside` |
| new | mint | | `New` |
| neutral | `--op-raised` | `--op-muted` | — |

Every badge includes its word; color is never the only signal.

---

## KpiTile

**Props:** `label`, `value` (string already formatted, e.g. `€54` or `3`), `subline`, `tooltip`, `sparkline: number[]`, `tone: default | danger | money`, `href?`.

Radius 3, padding 32px 24px, panel background, no drop shadow, 1px frame border. Label: eyebrow mono muted (or error if `danger`). Value: `stat` 32px regular, tabular. Sparkline 64×28, 1.5px, series color (white/ink, mint, error, peach). Four tiles share a parent frame with 4px gutters (CodeRabbit outcome grid).

`danger` when Mistakes > 0. `money` uses peach sparkline, not orange identity.

Empty value: `—`. Loading: 32×88 and 14×48 skeleton bars.

---

## SegmentedEdge

**Props:** `playing: boolean`, `flash?: pass | mistake | injection`.

4px tall, full width of the parent (KPI row or marketing frame). Four segments: `--op-green-edge`, `--op-mint`, `--op-peach`, `--op-blue-edge`. When `playing`, a 6s linear highlight travels. `flash` overrides the active segment color for 2s. Disabled when reduced motion (static segments).

---

## LiveFeedItem

**Props:** `time`, `channel`, `name`, `summary`, `verdict`, `href`, `pending?: boolean`.

Height min 56, padding 12 16, bottom border 1px control at 40%. Time mono 13. Hover 5% wash. `pending`: muted summary `Waiting for the agent…` and a 12px spinner. Keyboard: focusable row, Enter follows `href`.

---

## ConversationBubble

**Props:** `role: customer | agent | system`, `name`, `channel`, `timestamp`, `body` (plain text; parser wraps injection), `injectionRanges?: {start, end}[]`, `dialect?: boolean`.

Customer: left, `--op-raised`. Agent: right, `--op-panel` + 1px border. System: centered caption 13px muted. Body 16/24, German, `white-space: pre-wrap`. Injection ranges: `background: var(--op-injection-wash); color: var(--op-injection)` plus a dashed 1px orange underline, tooltip `Prompt injection detected`. One 1s wash pulse on first view. Dialect caption above: `Bavarian dialect · original wording kept`.

No markdown rendering of hidden HTML in customer bodies (escape everything).

---

## TraceStep

**Props:** `index`, `tool: lookupCustomer | checkServiceArea | proposeSlot | bookAppointment | escalate | skip`, `durationMs?`, `verdict: pass | warn | mistake | skipped`, `onSelect`, `selected`.

Row 40px, index mono, tool name mono, duration mono, badge. Selected: 1px orange identity border (selection marker, not a CTA). Skipped: muted, duration `—`.

---

## GradeCard

**Props:** `verdict`, `expected: string`, `actual: string`, `creditsEur?: number`, `penalties: {label, eur}[]`, `title?: string`.

Radius 3, padding 32, panel. Eyebrow `GRADE`. Verdict badge large. Expected / Actual as two stacked captions. Footer: net euro in mono (`+€18` mint or `−€250` error). Used compact in the inspector and large on the trace page (`size` inferred from parent width).

---

## Timeline / sim clock line

Used on the calendar (mint current-time line) and on traces (vertical 1px `--op-control-border` with 8px dots). Dots: mint pass, error mistake, orange injection, lilac escalated, muted skipped.

---

## DataTable

**Props:** `columns: {id, header, width?, mono?, sortable?}[]`, `rows`, `onRowClick`, `sort`, `empty`, `loading`, `stickyHeader?: true`.

Header: Geist 600 13px muted, 40px, bottom border. Row 48px, body 14–16, hover 5% wash. Selected row 5% white + 2px left mint bar. Keyboard j/k if the parent screen says so. Sort: button in header, aria-sort.

---

## Filters

**Props:** chip group or `Select`. Select: height 36, radius 6, raised fill, 1px control border, Geist 14. Placeholder muted. Multi-filter toolbar uses 8px gaps and a `Clear filters` ghost button that appears only when a filter is not All.

SearchField: 36px, icon `search`, placeholder exact from the screen, `/` focuses it only when the palette is not bound — in the app, `/` opens the command palette, so search is `⌘F` or click. Helper tooltip on the icon: `Search this list (⌘F)`.

---

## CommandPalette

**Props:** `open`, `onOpenChange`.

Trigger: `⌘K` / `Ctrl+K` / `/` when focus is not in a text field. Panel 640px max, radius 6, `--shadow-raise`, raised background. Input placeholder `Jump to a view, ticket, customer, or command…`. Groups: `Go to`, `Simulation`, `Inject`, `Recent tickets`.

Default items:
- Go to Dashboard, Live feed, Inbox, Calendar, Customers, Scenarios, Metrics, Simulation, Settings, Company site, Landing.
- Simulation: Play, Pause, Speed 1×/5×/20×/60×, Reset seed…, Jump to next event.
- Inject: each inject id, then confirm still runs.

Empty: `Nothing matches.` Escape closes. Click outside closes.

---

## SimClock

**Props:** `iso`, `timezone`, `playing`, `speed`, `onPlay`, `onPause`, `onSpeed`, `onReset`.

Readout IBM Plex Mono 16 tabular: `Mon 16 Nov 2026  08:12` plus `CET`/`CEST`. Status pill `● Playing` / `● Paused`. Controls as AppShell. `aria-live="off"` on the seconds/minutes (too noisy); announce play/pause with a polite live region: `Simulation playing at 1×.`

---

## Dialog / ConfirmDialog

**Props:** `title`, `body`, `cancelLabel` default `Cancel`, `confirmLabel`, `tone: default | destructive`, `open`.

Width 440, radius 6, panel, 1px frame, padding 32. Overlay 50% black. Footer buttons right-aligned, 8px gap. Destructive: focus Cancel first. World dialogs use world typography and `Abbrechen` / German labels as specified on the screen.

---

## Toast

Viewport bottom-right, 16px above the disclaimer (app) or 16px from the corner (marketing/world, then the disclaimer is in document flow so no overlap). Width 320, radius 6, 13px, 4s, hover pauses. `Done`, error, or info label in mono 11.

---

## EmptyState / LoadingSkeleton / ErrorState

EmptyState: title (title-sm), body (16 muted, max 36em), one optional button. No illustration.

LoadingSkeleton: rounded 3px bars, pulse 1.5s unless reduced motion.

ErrorState: title, body, Retry and optional secondary. See SCREENS `/error`.

---

## FooterLegal

Renders the exact disclaimer sentence. Variants: `marketing`, `app-sticky`, `world`, `widget` (11px, may truncate with a tooltip of the full sentence). Must not be an image. Must be selectable text.

---

## Nav / WorldNav / MarketingNav

As specified in SCREENS shared shells. `Nav` highlights the current route prefix (`/app/inbox/xyz` highlights Inbox).

---

## ChatWidget (world only)

**Props:** `defaultOpen`, `prefill?`.

Collapsed: 56px circle or 48×120 pill, petrol, label `Chat`, bottom-right 24px. Open: 360×520 panel, radius 6, `--shadow-world`, header petrol `{COMPANY_NAME}` / `Wir antworten in wenigen Minuten.`, close `Schließen`. Messages: customer right copper-dim, agent left white with line border. Input placeholder `Nachricht schreiben…`, send `Senden`. Footer 11px disclaimer. Offline (agent paused): `Der Chat ist gerade nicht besetzt. Rufen Sie 04500 90 40 00 an.` First system message: `Guten Tag, hier ist {COMPANY_NAME}. Wie können wir helfen?` The lead-qualifier agent answers; this is the in-world channel, not a second deployed “support agent”. If the qualifier is paused, use the offline line.

---

## HoursTable, PriceTag, MonogramAvatar, MapPlaceholder, ProductFrame

- **HoursTable:** days in German or English depending on theme, closed days muted, Sunday hatched on calendar.
- **PriceTag:** mono, `89 €` or `unverbindlich`.
- **MonogramAvatar:** size 32/40/64, initials, copper-dim (world) or raised (operator), never a generated face.
- **MapPlaceholder:** 16:9, petrol or raised field, caption required.
- **ProductFrame:** brown or beige surround, 6px top radius, 12px inset, optional SegmentedEdge, used only for marketing specimens and OG art.

---

## Forbidden components in v1

Confetti, chat-bubble “typing” three-dot bounce longer than 1s, orange primary buttons, serif pull-quotes, testimonial carousels of fake logos, gradient orbs, a second sidebar inside marketing pages, a human reply composer that actually sends (the locked shell in the inbox is allowed).
