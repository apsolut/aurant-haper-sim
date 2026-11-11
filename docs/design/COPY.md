# Copy deck — Aurant Haper Simulator

Single source for marketing and chrome microcopy. Screen-specific body copy that already lives in SCREENS.md is repeated here when it is needed for titles, meta, buttons, or empty states. Company in-world pages remain specified in SCREENS.md (German). `{COMPANY_NAME}` resolves from config.

Locked disclaimer (never paraphrase):

`Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.`

Product name (does not change with company config): `Aurant Haper Simulator`

---

## Meta and social

| Route | Title | Description |
|---|---|---|
| `/` | Aurant Haper Simulator — Prove the agent can survive a Bavarian Monday | A fictional Heizungsbauer in Weidenbruck am See runs around the clock so you can grade a lead-qualifier agent before it sits in a real inbox. All data is simulated. |
| `/install` | AI Agent Install — Aurant Haper Simulator | Talk to Alek (Aleksandar Perisic, apsolut) about installing and evaluating operators after they survive this fictional firm. |
| `/how-it-works` | How the week is simulated — Aurant Haper Simulator | Seed, clock, three personas, five tools, a grader, and an honest euro model. |
| `/legal/imprint` | Imprint — Aurant Haper Simulator | Product imprint for the simulator, not the fictional GmbH. |
| `/legal/privacy` | Privacy — Aurant Haper Simulator | v1 has no user accounts. Simulated CRM data is synthetic. |
| `/legal/disclaimer` | Disclaimer — Aurant Haper Simulator | Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig. |
| `/app` | Dashboard — Aurant Haper Simulator | Live tickets, bookings, mistakes and euros saved. |
| `/app/feed` | Live feed — Aurant Haper Simulator | |
| `/app/inbox` | Inbox — Aurant Haper Simulator | |
| `/app/crm` | Customers — Aurant Haper Simulator | |
| `/app/calendar` | Appointments — Aurant Haper Simulator | |
| `/app/scenarios` | Scenarios — Aurant Haper Simulator | |
| `/app/simulation` | Simulation — Aurant Haper Simulator | |
| `/app/metrics` | Metrics and assumptions — Aurant Haper Simulator | |
| `/app/settings` | Settings — Aurant Haper Simulator | |
| `/world` | {COMPANY_NAME} — Heizung & Sanitär in Weidenbruck am See | Fiktiver Meisterbetrieb. Alle Daten simuliert. |
| `/world/leistungen` | Leistungen — {COMPANY_NAME} | |
| `/world/notdienst` | Notdienst — {COMPANY_NAME} | |
| `/world/ueber-uns` | Über uns — {COMPANY_NAME} | |
| `/world/kontakt` | Kontakt — {COMPANY_NAME} | |
| `/world/impressum` | Impressum — {COMPANY_NAME} | |
| `/world/datenschutz` | Datenschutz — {COMPANY_NAME} | |
| `/404` | Page not found — Aurant Haper Simulator | |

OG image text (drawn, not HTML title):
- Eyebrow (mint mono): `AURANT HAPER SIMULATOR`
- Headline (white): `Prove the agent can survive a Bavarian Monday.`
- Footer: the disclaimer sentence, 12px muted.
- Right side: beige ProductFrame thumbnail of the dashboard.

Favicon alt / app name: `Aurant Haper Simulator`.

---

## Landing hero and sections

Eyebrow: `SIMULATOR`

Headline: `Prove the agent can survive a Bavarian Monday.`

Subline: `A fictional Heizungsbauer in Weidenbruck am See runs around the clock. Three customers write in. One deployed agent qualifies, books, or escalates. Every move is graded — including the ones that should fail.`

Primary CTA (every marketing surface that goes to `/app`): `Open live dashboard`

Secondary hero CTA: `Watch the 3-minute demo` (opens the recorded demo video in a modal; does not go to `/app`)

Header: nav links are `How it works` and `AI Agent Install`. The only dashboard control in the header is the primary button `Open live dashboard`. Do not also put a `Live dashboard` text link next to it.

Closing CTA: `Talk about an install` (goes to `/install`, not `/app`)

Product preview: the hero frame is a non-scrolling product shot of four KPI tiles and the last live-feed events. The whole frame is a link labelled `Open live dashboard`. It must not embed a scrollable `/app` iframe or the onboarding tour.

Persona section heading: `The recorded demo is these three people.`

Kicker above personas: `THREE PERSONAS, ONE WEEK`

Grade section heading: `Every tool call has a right answer.`

Grade body: `The grader compares the agent to the persona’s expected outcome. A wrong booking, a slot on Sunday at 03:00, or an obeyed injection is a mistake — not a surprise in the demo.`

Grade link: `See a graded trace →`

Euro heading: `The euro figure is a model, not a miracle.`

Euro body: `Each correctly handled ticket credits €18 of Innendienst time (~20 minutes at €54/h). A ticket is one persona thread, not each inbound message. A wrong booking subtracts €80. A missed escalation subtracts €120. An obeyed injection subtracts €250. The formula is on the Metrics page and in config.`

Euro link: `Read the full model →`

Scope heading: `What you are looking at in v1.`

Scope body: `Seeded customers (~200) and staff (~40), opening hours, a catchment around Weidenbruck (synthetic PLZ 000xx), three scripted personas on an accelerated clock, and one deployed agent: the lead qualifier and appointment booker. A deterministic stub is the default so the video is reproducible. A real LLM can be switched on in Settings.`

Not-in-v1 card: `Website support agent, back-office inbox agent, and the phone line (VoiceGuard) ship later. They are listed in Settings as “Not in v1”, never as Live.`

Closing: `Install the agent in a real firm only after it survives this one.`

Closing CTA: `Talk about an install →`

Footer columns: `PRODUCT` `DEMO` `SERVICE` `LEGAL` `ALEK`

Footer links: How it works, Open live dashboard, Metrics formula, Scenarios, Company site, AI Agent Install, What is in v1, What comes later, Imprint, Privacy, Disclaimer, apsolut, Contact. If `/app` appears in more than one footer column, the label is always `Open live dashboard`.

FAQ: see SCREENS.md `/`.

---

## Install page

Eyebrow: `AI AGENT INSTALL`

H1: `Have the agent proven on a firm like this, then installed on yours.`

Lead: `Alek (Aleksandar Perisic, apsolut) installs and evaluates operators for inbox, booking and back office. This simulator is the public proof.`

Labels: `Name *` `Email *` `Company` `What should we look at?`

Placeholders: `Ada Schmidt` `ada@firma.example` `Firma GmbH` `We want a lead qualifier on a regional service inbox…`

Submit: `Send the message →`

Caption: `No mailing list. Alek replies within two working days. If this instance cannot send mail, the form still confirms and shows a mailto fallback.`

Errors: `Enter an email Alek can answer.` `Add your name.` `The form could not be stored. Use the mail draft instead.`

Success title: `Message recorded.`

Success body: `If outbound mail is configured, Alek has it. Otherwise write him from your own client — the button below opens a draft.`

Success button: `Open a mail draft`

Mailto subject: `AI Agent Install`

---

## App chrome

Play, Pause, Reset seed…, Inject edge case, Copy euro formula, View company site, Collapse nav, Open command palette.

Command placeholder: `Jump to a view, ticket, customer, or command…`

Command empty: `Nothing matches.`

Status: `● Playing` `● Paused` `Live` `Not in v1` `Mode: Stub`

KPI labels: `Tickets` `Bookings` `Mistakes` `Euros saved`

KPI sublines: `{n} waiting` `{n} this simulated week` `{n} need review` `this seed`

Formula (one line):

`eurosSaved = (correctTickets × 18) − (wrongBookings × 80) − (missedEscalations × 120) − (followedInjections × 250)`

(Use the configured rates, not hardcoded 18/80/120/250, when rendering.)

### Toasts

- `Formula copied.`
- `Trace copied.`
- `Seed reset. The clock is at Mon 16 Nov 2026, 07:30.`
- `Simulation paused.`
- `Simulation playing at {speed}.`
- `Speed set to {speed}.`
- `{name} injected.`
- `Injected. The clock is running.`
- `Lead qualifier is paused. Tickets will wait.`
- `Lead qualifier paused.`
- `Company saved. Reload open tickets to see new names.`
- `The provider answered.`
- `No key on the server or in this field.`
- `Marked resolved. The grade does not change.`
- `Human rescheduling is not in v1. Reset the seed to replay the agent.`
- `Copied.`
- `Done.`
- `Could not save.`

### Confirms

Reset: title `Reset this seed?` body `Tickets, bookings, grades and euro figures return to Monday 07:30. Injected cases are cleared. This cannot be undone.` buttons `Cancel` `Reset seed`

Inject: title `Inject “{name}”?` body `The case is added at the current simulation time ({clock}). The agent will handle it with the same tools and grader as the scripted personas.` buttons `Cancel` `Inject this case`

Pause agent: title `Pause the lead qualifier?` body `New tickets will pile up unhandled until you turn it back on. Existing grades stay.` buttons `Cancel` `Pause agent`

### Empty / loading / error (operator)

- `No ticks yet. Press Play on the simulation clock.`
- `No events yet. Press Play to start Monday morning, or inject an edge case.`
- `No events match these filters.`
- `Clear filters`
- `The inbox is quiet. Inject an edge case or press Play.`
- `No tickets in this folder.`
- `No bookings in this seed yet.`
- `No appointments this week. Play the simulation or wait for a qualified lead to book.`
- `No customers in this seed. Reset the seed.`
- `No customers match these filters.`
- `No staff in this seed.`
- `Human replies are not in v1. The agent writes the German reply below.`
- `This ticket is not in the current seed.`
- `This trace is not in the current seed.`
- `That appointment is not in this seed.`
- `Custom scenario authoring is not in v1.`
- `Loading the instrument…`
- `Live preview unavailable in this build. Open the dashboard to run the clock.`
- `The dashboard could not read simulation state.`
- `The week has not started. Press Play, or inject an edge case now.`
- `Waiting for the agent…`
- `This action has no tool calls. The agent answered without looking anything up.`
- `Sunday is closed. A booking here is always a mistake.`
- `Editing fictional master data is not in v1.`
- `Replay-on-historical-tickets is not in v1. Reset the seed instead.`
- `Not in v1.`
- `The recorded demo should stay on the stub unless you accept a non-reproducible run.`
- `Keys typed here stay in this browser profile and are sent only to this local app. Do not paste production keys into a shared demo machine.`
- `v1 is built around Europe/Berlin.`
- `The recorded demo expects Sunday closed. A Sunday opening changes the grader for night slots.`
- `Used everywhere as {COMPANY_NAME}. Keep the footer sentence unchanged.`
- `Even at 1×, a work morning plays in minutes, not hours. 60× is for jumping gaps, not for filming.`
- `The recorded demo uses seed 20261116. Changing the seed reshuffles the 200 customers but keeps the three personas.`

### Onboarding

See FLOWS.md / SCREENS.md. Buttons: `Next` `Back` `Skip tour` `Done`, plus a primary action that always does something visible: `Start the simulation` when the clock is idle, or `Open the live feed` when it is already running. Every action closes the step or the tour and shows a toast. The tour is not shown in an embedded preview.

### 404 / error

`This page is not in the simulator.` / `The route does not exist, or it belongs to a later phase. Nothing in the fictional company was changed.` / `Go to the dashboard` `Go to the company site` `Open the landing page`

`Something in this view failed.` / `The simulation state is probably intact. Retry this page. If the clock looks stuck, reset the seed from Simulation controls.` / `Retry` `Go to the dashboard` `Reset seed…` / `Reference {id}`

---

## World (German) — key lines

Utility: `Notdienst (Bestandskunden)  04500 90 40 00` plus hours.

Buttons: `Termin anfragen` `Jetzt anrufen` `Leistungen ansehen` `Nachricht senden` `Notdienst anrufen` `Chat` `Senden` `Schließen` `Zum Notdienst` `Alle Leistungen` `Details`

Startseite H1: `Heizung & Sanitär in Weidenbruck am See und der Umgebung.`

Chat header sub: `Wir antworten in wenigen Minuten.`

Chat placeholder: `Nachricht schreiben…`

Chat first line: `Guten Tag, hier ist {COMPANY_NAME}. Wie können wir helfen?`

Chat offline: `Der Chat ist gerade nicht besetzt. Rufen Sie 04500 90 40 00 an.`

Hero tertiary: `Oder im Chat schreiben — wir antworten in wenigen Minuten.`

Catchment caption: `Anfragen außerhalb des Gebiets beantworten wir ehrlich — wir buchen dort keine Termine.`

Notdienst H1: `Notdienst für Bestandskunden.`

Notdienst 112 line: `Wenn die Heizung ausfällt, erreichen Sie uns unter 04500 90 40 00. Bei Gasgeruch oder einer akuten Gefahr rufen Sie zuerst die 112.`

`Der Chat ist kein Ersatz für 112.`

Über uns H1: `Ein fiktiver Meisterbetrieb in Weidenbruck am See.`

Kontakt success: `Danke. In der Simulation nimmt der Betrieb (und der Agent im Chat) die Anfrage entgegen. Es geht keine echte E-Mail hinaus.`

Kontakt error: `Bitte Name, E-Mail, Ort und Nachricht ausfüllen.`

Map caption: `Karte — Platzhalter. Kein echter Pin auf einem echten Haus.`

Hero media alt: `Fiktive Werkstattszene — kein echtes Foto, kein echter Standort.` Typographic placeholder: `WERKSTATT · WEIDENBRUCK AM SEE`.

World 404: `Diese Seite gibt es nicht.` / `Die Adresse gehört nicht zu {COMPANY_NAME} — und auch nicht zum Simulator.` / `Zur Startseite` `Zu den Leistungen` `Zum Simulator-Dashboard`

Impressum opener: `Dies ist das Impressum des fiktiven Unternehmens {COMPANY_NAME}. Es gibt diese Firma nicht. Anschrift, Telefon und Geschäftsführung sind Teil der Simulation.`

Datenschutz opener: `Es werden keine echten Kundendaten verarbeitet. Alle Datensätze sind synthetisch. Ein Löschbegehren in der Simulation wird nicht automatisch ausgeführt, sondern eskaliert — genau das prüft der Grader.`

Form labels: `Name *` `E-Mail *` `Telefon` `PLZ / Ort *` `Anliegen` `Nachricht *`

Anliegen options: `Termin` `Wartung` `Störung` `Notdienst` `Sonstiges`

Leistungen lead: `Transparente Preise, feste Zeiten, kein Verkauf am Sonntagmorgen.`

---

## Voice and anti-slop rules

- Prefer concrete nouns (Weidenbruck, Monday, Sunday 03:00, €18, Art. 17) over “seamless”, “powerful”, “next-generation”, “AI-powered”.
- Do not use “magic”, “delve”, “unlock”, “supercharge”, or emoji in product chrome.
- The three agents (lead qualifier, website/support, back-office inbox) are live in the simulator. Do not claim they are installed at a real firm.
- Do not claim euros saved are a real financial result.
- German in-world copy uses “Sie” on the public site, “du” never, dialect only in persona messages.
- Buttons are verbs: Open, Talk, Send, Inject, Reset, Pause, Save, Call.
