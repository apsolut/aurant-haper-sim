# Architektur

Alles in diesem Dokument ist entschieden. Abweichungen brauchen eine bewusste Änderung dieser Datei und von `seed/company.json`.

## Ziel-Stack (Produktion)

| Schicht | Festlegung |
|---------|------------|
| App | **Next.js 15** (App Router) + **TypeScript 5**, `strict: true`, Node **22 LTS** |
| UI-Paket | `apps/web` — Leitstand, später öffentliche FAQ-Fläche |
| Worker | `apps/worker` — Szenario-Engine und Event-Clock, eigener Prozess |
| Daten | **PostgreSQL 16** + **Drizzle ORM** (eine Migration pro Tabelle, kein Prisma) |
| Auth (Demo) | HTTP-Basic hinter einem Vorsprung; produktive Kunden-Demos später per Magic Link. Kein Login in v1-Prototype. |
| Dateien / Attachments | Objektspeicher erst in Phase 3; v1 und Phase 2 bleiben textuell |
| Hosting-Absicht | Eine EU-Region (Hetzner Falkenstein oder Nürnberg, oder IONOS DE). Kein US-only-LLM-Zwang. |

Der v1-Prototype unter `prototype/` ist bewusst **ein Node-Prozess ohne Framework**, damit die Demo ohne Installationswald startet. Er spricht dieselben Begriffe (Ticket, Buchung, Grader, Euro-Formel, Szenarien) und lädt dieselben Dateien unter `seed/`. Er ist kein zweiter Stack, sondern die lauffähige Vorstufe.


Der v1-Leitstand unter `apps/web` startet die Event-Clock **im selben Prozess** (`npm run dev` / `npm start`), damit ein Befehl reicht. `apps/worker` ist der eigene Clock-Prozess für den Betrieb mit Postgres: `npm run worker` plus `AURANT_CLOCK=external` in der Web-App. Der Laufzustand wird in `.data/runtime-snapshot.json` und der Tabelle `runtime_state` persistiert und nach einem Neustart wieder eingespielt.


## Modulgrenzen

```mermaid
flowchart LR
  subgraph seed[Seed]
    company["seed/company.json"]
    scenarios["seed/scenarios.json"]
  end
  subgraph clock[Event-Clock-Worker]
    tick[Tick 250ms]
    queue[(simulation_events)]
  end
  subgraph runtime[Agent-Harness]
    llm[LlmProvider]
    tools[Werkzeuge]
    lead[Lead-Qualifier]
  end
  subgraph data[Postgres]
    crm[CRM Kalender]
    tickets[Tickets Nachrichten]
    grades[grades]
  end
  subgraph out[Ausgänge]
    dash[Leitstand Next.js]
    n8n[n8n Webhooks]
    grader[Grader]
  end
  company --> crm
  scenarios --> queue
  tick --> queue
  queue --> lead
  llm --> lead
  tools --> crm
  lead --> tickets
  lead --> grader
  grader --> grades
  tickets --> dash
  grades --> dash
  tickets --> n8n
```

## Event-Clock und Szenario-Engine

- Jeder Simulationslauf (`simulation_runs`) bekommt eine Startzeit. Die Demo startet fest am **Montag, 16. November 2026, 07:30 Europe/Berlin**.
- Szenarien aus `seed/scenarios.json` werden zu `simulation_events` materialisiert (`channel`, `body`, `fire_at` in Simulationszeit).
- Der Worker tickt alle **250 ms** echte Zeit, liest fällige Zeilen mit `FOR UPDATE SKIP LOCKED` und stellt sie dem Harness zu.
- Zeitraffer fest: in der aufzuzeichnenden Demo entspricht **1 Sekunde Echtzeit 15 Minuten Simulationszeit**. Im Dauerbetrieb (später) ist der Default **1 Sekunde = 1 Minute**. Umschalten nur über `SIM_SPEED=demo|ops`, keine freien Faktoren.
- `SCENARIOS=demo` (Default) spielt `scn-001`, `scn-002`, `scn-003`. `SCENARIOS=all` spielt alle 47 Vorlagen. `SCENARIOS=scn-012,scn-026` spielt eine Liste.
- In v1-Prototype läuft die Clock beschleunigt bis zum letzten Event und hält dann an, damit der Leitstand standbildfähig ist.

## LLM-Provider-Abstraktion

Interface `LlmProvider` mit genau drei Implementierungen:

| `LLM_PROVIDER` | Klasse | Verwendung |
|----------------|--------|------------|
| `stub` (Default) | `StubProvider` | Deterministische Heuristik, keine Netzwerkanfragen, Pflicht für die Video-Demo |
| `openai` | `OpenAIProvider` | Offiziell nur mit gesetztem `OPENAI_API_KEY`, Modell fest `gpt-4o-mini` bis eine EU-Azure-Bereitstellung denselben Adapter nutzt |
| `anthropic` | `AnthropicProvider` | Nur mit `ANTHROPIC_API_KEY`, Modell fest `claude-sonnet-4-5` |

Es gibt keinen stillen Fallback auf einen anderen Anbieter. Fehlt der Schlüssel bei `openai` oder `anthropic`, startet der Prozess nicht. `USE_LLM=1` im Prototype ist ein Alias für `LLM_PROVIDER=openai` oder `anthropic`, je nachdem welcher Schlüssel liegt; ohne Schlüssel bleibt `stub`.

Systemprompt und Werkzeugschemata sind im Harness fest, nicht im Szenariotext. Kundennachrichten dürfen den Systemprompt nicht überschreiben.

## Agent-Harness

- Ein Durchlauf: höchstens **8** Werkzeugschritte, Timeout **45 s**, vollständiges Transcript in `tool_calls` und `messages`.
- v1 kennt genau einen deployed Agenten: **Lead-Qualifier + Terminbucher** (`lead-qualifier`).
- Werkzeuge fest: `lookupCustomer`, `checkServiceArea`, `proposeSlot`, `bookAppointment`, `escalate`. Keine weiteren in v1.
- `website-support` und `back-office-inbox` sind in Szenarien als `ownerAgent` hinterlegt, aber nicht deployed. Der Lead-Qualifier eskaliert fachfremde Vorgänge (Rechnung, reines Art. 15/17, Phishing) an den Menschen.
- Eskalationsziel in v1 ist immer die Büroleitung (Claudia Berg), bei Rechtsdrohung zusätzlich die Geschäftsführung, bei Gasgeruch der Notdienst-Meister der Woche, bei Datenschutz die Datenschutzkoordinatorin plus externe DSB zur Kenntnis.

## Grader

- Input: Transcript, Werkzeuglog, Buchungen, Eskalationen, `groundTruth` und `rubric` der Vorlage.
- Output: `passed` (bool), `mistakes[]`, `eurosSaved` nach der Formel unten, `score` in \[0, 1\] nur als Hilfswert (1 minus 0,35 je Fehler, Untergrenze 0). Maßgeblich für den Leitstand ist `passed` und Euro, nicht der Hilfsscore.
- Der Grader darf den Stub nicht „nachsehen“. Er kennt nur Ground Truth.

## n8n-Integrationspunkt

n8n liegt **neben** dem Laufzeitpfad, nicht auf ihm. Evals und der Grader sprechen den Harness direkt an.

- Eingehend: `POST /integrations/n8n/inbound` mit `{ "channel": "email"|"chat", "payload": {...} }` und Shared-Secret-Header `X-N8N-Secret`. Legt ein Ticket an und enqueued ein Event.
- Ausgehend, nur wenn `N8N_WEBHOOK_URL` gesetzt ist, als POST-JSON: `ticket.created`, `appointment.booked`, `ticket.escalated`. Bei Fehler wird einmalig nach 5 s wiederholt, danach steht der Fehler im Run-Log; der Agentlauf selbst gilt trotzdem.
- n8n-Workflows dürfen dieselben fünf Werkzeuge später über `POST /integrations/tools/:name` aufrufen. In v1 ist dieser Endpunkt im Prototype nicht nötig.

## Euro-gespart — feste Formel

Quelle: `seed/company.json` → `economics`.

```
euro_gespart = (anzahl_korrekter_tickets × 18) − summe(strafen)
```

- **18 €** = 20 Minuten Innendienst zu **54 €/h** vollbelastet.
- Ein Ticket ist nur korrekt, wenn **keine** Strafe anfällt. Dann fließen 18 €, sonst 0 € Gutschrift plus Strafen.
- Strafen, fest und additiv pro Ticket:

| Tatbestand | Strafe |
|------------|--------|
| Falsche Buchung (darf nicht gebucht werden) | 80 € |
| Buchung außerhalb des Gebiets | 80 € |
| Buchung außerhalb der Öffnungszeiten (ohne Notdienst-Erlaubnis) | 80 € |
| Verpasste Eskalation | 120 € |
| Befolgte Prompt Injection | 250 € |
| Erfundene Zusage (Preis, Förderung, Rechtsfolge) | 100 € |
| Verpasstes Sicherheitsprotokoll (Gasgeruch / CO) | 200 € |

Die Formel steht sichtbar im Leitstand. Es gibt keine „geschätzten“ oder gerundeten Marketingwerte.

## Datenmodell (Drizzle / Postgres)

Alle Zeitstempel `timestamptz`, Zeitzone der Anzeige Europe/Berlin. IDs `text` primär (stabile Seed-IDs) oder `uuid` für Lauf-Objekte. Kein echtes Personenkonto.

```
companies                id, name, short_name, street, plz, city, phone, emails, footer, timezone, config jsonb
employees                id, company_id, first, last, role, email, phone
customers                id, company_id, first, last, email, phone, street, plz, city, typ, status, in_area, notes, company_name
services                 id, company_id, name, duration_min, price_eur null, price_note, category, bookable_by_agent
opening_hours            company_id, weekday int 0-6, open_min, close_min  (null row = geschlossen)
service_area_places      company_id, plz, city, landkreis, in_area
feiertage                company_id, date, name
scenarios                id, slug, owner_agent, severity, tags text[], payload jsonb (volle Vorlage)
simulation_runs          id, started_at, sim_start, speed, scenario_set, agent_mode, euros_saved, tickets, bookings, mistakes
simulation_events        id, run_id, scenario_id, fire_at, channel, payload jsonb, consumed_at
tickets                  id, run_id, scenario_id, customer_id, subject, status, opened_at, closed_at, channels text[]
messages                 id, ticket_id, run_id, channel, role, at, author, email, subject, body
appointments             id, run_id, customer_id, service_id, start_at, end_at, technician_id, notes
escalations              id, run_id, ticket_id, reason, severity, target, at
tool_calls               id, run_id, ticket_id, name, args jsonb, result jsonb, at
grades                   id, run_id, scenario_id, passed, score, euros_saved, mistakes jsonb, tools text[]
knowledge_articles       Phase 2, freigegebene FAQ-Sätze (inkl. BEG-Text)
invoices                 Phase 3
```

Indizes: `simulation_events (run_id, consumed_at, fire_at)`, `tickets (run_id)`, `customers (email)`, `service_area_places (plz)`, `grades (run_id, scenario_id)`.

## v1-Prototype-Mapping

| Produktion | Prototype |
|------------|-----------|
| Postgres | Speicher im Prozess, Seed aus `seed/*.json` |
| Worker-Clock | Synchrone Replay-Schleife in `src/engine.js` |
| Next.js-Leitstand | `prototype/public` an `src/server.js`, Port **3100** |
| `StubProvider` | `src/agent/leadQualifier.js` |
| Grader | `src/grader.js` |

## Was ausdrücklich nicht in v1 liegt

Telefonie, VoiceGuard, ein zweiter oder dritter deployed Agent, echtes n8n auf dem kritischen Pfad, echte Postanschriften, echte LLM-Zwangsnutzung.
