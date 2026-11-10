# UX audit — Aurant Haper Simulator

Date: 10 Nov 2026 (Europe/Berlin). Audit of every marketing, console, and world route at 1440, 1280, 1024, 768, and 390 px. The user-visible defect was **buttons wrapping onto two lines**; the pass also covered overflow, mobile navigation, footers, tables, dead controls, and copy.

Before shots: `screenshots/ux-audit/before/`. After shots: `screenshots/ux-audit/after/` (full-page plus `*-viewport.png` crops). Comparison boards: `screenshots/ux-audit/compare-*.png`.

Visual direction stayed locked to the existing design system (dark CodeRabbit/Axiom console, Geist + IBM Plex Mono, mint for pass, orange for injection only). Patterns borrowed from Linear-style dense headers and overflow menus: controls stay on one line; secondary actions collapse; the console gets a full mobile drawer rather than a four-item tab strip alone.

## Issues found and fixed

### Button and label wrapping (primary report)

| # | Where | Issue | Fix |
|---|---|---|---|
| 1 | Shared `Button` | Fixed height (`h-9`) but text could wrap inside the chip. “Reset seed…”, “View company site”, “Open the live dashboard →”, “Open tickets” broke onto two lines. | `whitespace-nowrap shrink-0` on every button. Mobile height is 44px (`h-11`), desktop stays 36px (`sm:h-9`). |
| 2 | Console header at 1024 and below | Clock, Play, speed, Reset, View company site, and ⌘K fought for one row. Labels wrapped and overlapped the clock. A first fix used CSS ellipsis on the clock (`Mon 16 Nov 2026 11:… CET`), which cut off the time — worse than wrapping. | Toolbar is `shrink-0` and nowrap. Below `lg` the toolbar wraps onto its own row so the clock is never crushed. The clock **never truncates**: it measures the cluster and steps full readout → drop weekday → `HH:MM` + zone, always with `tabular-nums`. “View company site” is a globe icon with a tooltip at `lg` (1024) and a text button from `xl`. Reset stays **Reset seed…** because it opens a confirm dialog. Play/Reset/⌘K drop to icon-only on small screens (accessible name kept). |
| 3 | `hidden lg:inline-flex` on “View company site” | Button’s base `inline-flex` beat Tailwind `hidden`, so the link showed and wrapped even at 390. | Render it in an `xl:inline-flex` wrapper instead of fighting utilities. |
| 4 | Marketing header at 1024 | Nav CTA “Open the live dashboard →” wrapped. | Compact header label **Open dashboard** (arrow from the primary button). Hero and closing CTAs keep the long line. Desktop nav starts at `lg`, hamburger below that. |
| 5 | Badges | “In catchment” could wrap in tight table cells. | `whitespace-nowrap shrink-0` on `Badge`. |

### Layout, overflow, and navigation

| # | Where | Issue | Fix |
|---|---|---|---|
| 6 | Console sidebar at 768 | `md:flex` kept the 220px sidebar, crushing the header and inbox. | Sidebar from `lg` (1024) up. |
| 7 | Console on a phone | Only Dashboard / Inbox / Calendar tabs; “More” went to Settings and had no icon. No way to reach Feed, Customers, Scenarios, Metrics, or Simulation. | Hamburger + full-height drawer with every nav item, “View company site”, and the legal footer. Bottom tabs: Dashboard, Inbox, Calendar, More (opens the drawer). `More` has an icon. Column padding keeps chrome off the footer. |
| 8 | World site | No mobile navigation at all. Utility bar “Notdienst (Bestandskunden) …” overflowed a fixed 32px row. | Hamburger + sheet. Utility bar wraps; short label **Notdienst 04500 90 40 00**. Chat widget uses `min(360px, 100vw-24px)`. |
| 9 | Legal footer | App footer was `h-9` and clipped the German sentence on a phone. Chat widget used `truncate`. | Footer is auto-height, `text-pretty`, wraps onto two readable lines. Widget footer no longer truncates. Console shell is `h-dvh overflow-hidden` so the footer stays on screen without a sticky mid-page ghost. |
| 10 | Inbox | Four panes (folders, list, thread, inspector) overflowed and stacked characters at 768. | Folders become a horizontal pill scroller below `lg`. List-only on `/app/inbox`; thread on a ticket with a Back control. Inspector stacks under the thread below `xl`. |
| 11 | CRM, staff, metrics, dashboard booking table | Wide tables blew out the page on 390. | Shared `ScrollTable` (`overflow-x-auto`). |
| 12 | Dialogs and tour | Fixed `w-[440px]` / `w-[560px]` / `w-[420px]` overflowed a 390 viewport. Inject overlay ignored Escape. | `w-[min(…,calc(100vw-32px))]`. Palette has horizontal padding. |
| 13 | Page overflow (~108px) on every `/app` route at 390 | Header would not shrink, so the document scrolled sideways. | Fixed by the header toolbar + `min-w-0` clock + `h-dvh` shell. |
| 14 | Settings | No way to move between settings pages without going back to the index. Tabs would have been 36px on a phone. | Horizontal `SettingsNav` on every settings screen, `h-11` on mobile. |

### Other UX defects

| # | Where | Issue | Fix |
|---|---|---|---|
| 15 | Calendar “Today / ◀ / ▶” | Buttons did nothing. The week is fixed to the seed. | Replaced with “Week of 16–22 Nov 2026” and a short note that the seed week is recorded, not paged. |
| 16 | World homepage | Leftover typographic placeholder `WERKSTATT · STARNBERG · PLATZHALTER`. | `WERKSTATT · WEIDENBRUCK AM SEE` and “Fiktive Werkstattszene — kein echtes Foto, kein echter Standort.” `COPY.md` updated. |
| 17 | Icon-only header controls | Play / Reset / palette had no accessible name when the label was hidden. | `ariaLabel` on `Button`. |
| 18 | Marketing / world menus | Menu hit areas were icon-sized only. | 44px targets. |
| 19 | Copy | Header CTA documented as the long hero line. | `COPY.md` notes the compact nav label. |

## Checks that stayed clean or were only screenshot artifacts

- The legal sentence is present on every route (smoke + layout tests).
- Focus rings already used a 2px `--op-focus` outline; a dedicated test focuses the header Play control.
- Mid-page footer ghosts in early full-page screenshots were `position: sticky` composited into the stitch; the shell no longer uses sticky.
- The Next.js “N” badge in after shots is the dev overlay, not product UI.

## Remaining / accepted

- On a 390px world homepage the chat FAB still sits on the typographic workshop panel — intentional, same placement as desktop, now clamped to the viewport.
- Booking tables on a phone scroll horizontally inside their container; service names may be clipped until the user scrolls. That is preferred to wrapping the grid or shrinking type.
- The desktop button height remains 36px (`sm:h-9`) per the design system. Mobile chrome and primary buttons are 44px.
- Anthropic eval, voiced demo, and the GitHub remote were out of scope for this pass.
- Some after full-page files in `screenshots/ux-audit/after/{width}/` were captured while the seed was mid-run or before the last shell tweak. Prefer the `*-viewport.png` / `app-header.png` files and the comparison boards for review.

## Test results (10 Nov 2026, Europe/Berlin)

- `npm run typecheck` — pass (packages/sim + apps/web).
- Playwright `e2e/ux-layout.spec.ts` — 5/5 pass (layout at 1440, 1024, 768, 390; focus ring). The test walks every marketing, console, and world route and fails on control text wrap, label ellipsis (`scrollWidth > clientWidth`) on the sim clock, header buttons, and nav, a missing “View company site” control at ≥1024, horizontal page overflow, clipped/truncated legal footer, uncontained table overflow, missing mobile nav, undersized mobile chrome targets, and dialogs wider than the viewport.
- Playwright `e2e/smoke.spec.ts` — 30/30 pass (routes, footer sentence, 404, redirects).
- `npm run build` — pass (Next.js 15 production build of apps/web).

## Comparison images and best after shots

- `screenshots/ux-audit/compare-header-1024.png` — wrapped Reset / View company site vs a one-line toolbar whose clock shows a full `11:02 CET` (no ellipsis) and a globe icon for “View company site”. Regenerated after the clock-stepping fix.
- `screenshots/ux-audit/compare-landing-header-1024.png` — wrapped “Open the live dashboard →” vs “Open dashboard”.
- `screenshots/ux-audit/compare-dashboard-768.png` — crushed header + sidebar vs hamburger console.
- `screenshots/ux-audit/compare-dashboard-390.png` — wrapped header and clipped footer vs compact clock and readable footer.
- `screenshots/ux-audit/compare-inbox-768.png` — four-pane crush vs folder pills + list.
- Best after: `screenshots/ux-audit/after/1440/app-dashboard-viewport.png`, `screenshots/ux-audit/after/390/app-dashboard-viewport.png`, `screenshots/ux-audit/after/390/landing-viewport.png`, `screenshots/ux-audit/after/1440/landing-viewport.png`.


## Follow-up (same day, Europe/Berlin)

CSS ellipsis on the sim clock at 1024 was rejected: the time must never be cut off. `SimClock` now measures candidate strings with an off-document probe and steps the format. Layout tests assert `HH:MM` is present, no `…` appears, and clock/button/nav labels are not ellipsis-truncated. Typecheck, layout, smoke, and production build were re-run and passed after this change.
