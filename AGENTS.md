# AGENTS.md

Hinweise für alle, die in diesem Repository arbeiten (Mensch oder Coding-Agent).

## Was das ist

Aurant Haper Simulator: ein **fiktiver** bayerischer Heizungs- und Sanitärbetrieb, mit dem AI-Agenten unter Stress gesetzt und Alecks Angebot „AI Agent Install“ vorgeführt wird. Alles ist simuliert. Firmenname, Fußtext, Preise, Gebiet und Beschäftigte stehen in [`seed/company.json`](./seed/company.json) und werden vom Prototype nur re-exportiert. Nicht in String-Literalen suchen und ersetzen.

Fußtext (auf jeder Nutzerfläche Pflicht):

`Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.`

Dokumentation liegt unter [`docs/`](./docs/README.md): Plan, Architektur, Unternehmensbibel, Szenarien, Leitstand-Kennzahlen. Visual Design entsteht in [`docs/design/`](./docs/design/) durch einen anderen Auftrag.

## Regeln

- Keine echten Personendaten. Nur fiktive Menschen, nur synthetische Orte. Keine echten Straßen in Starnberg, München, Hamburg oder anderswo. PLZ-Namensraum ist `000xx`.
- Keinen zweiten oder dritten **deployed** Agenten ergänzen, solange der aktuelle Meilenstein das nicht sagt.
- Kein Cognigy-Code, keine internen Materialien.
- Keine Geheimnisse, Maschinenpfade oder lebende API-Schlüssel committen.
- Öffentlicher git-push / Deploy nur außerhalb von Alecks Cognigy-Arbeitszeit (Werktags tagsüber), außer er erlaubt es ausdrücklich. Das GitHub-Repo legt er unter `apsolut` an.
- Nicht in seinem Namen auf X oder LinkedIn posten; höchstens Entwürfe.
- Keine Namensdebatten. Der Arbeitstitel bleibt in der Firmendatei.
- Keine TBDs und keine offenen Optionsblöcke in neuen Docs. Eine Entscheidung festschreiben.

## Erster Meilenstein (v1 — aufzeichenbare Demo)

Das ist der MVP. Fertig ist er nur, wenn all das gilt:

1. Seed aus genau **200** fiktiven CRM-Kunden, **40** namentlichen Beschäftigten, Leistungen, Preisen und Öffnungszeiten ([docs/COMPANY.md](./docs/COMPANY.md)).
2. Simulator-Engine, die **jede** Vorlage aus [`seed/scenarios.json`](./seed/scenarios.json) abspielen kann (47 Stück, inkl. der genannten Kantenfälle). Default der Demo bleiben die drei Personas `scn-001`–`scn-003`.
3. **Ein** deployed Agent: **Lead-Qualifier + Terminbucher**, Werkzeuge `lookupCustomer`, `checkServiceArea`, `proposeSlot`, `bookAppointment`, `escalate`. Stub ist Default; echter LLM nur mit gesetztem Provider und Schlüssel.
4. Lokaler Leitstand: Tickets, Buchungen, Fehler, Euro gespart, Fußtext. Definitionen in [docs/DASHBOARD.md](./docs/DASHBOARD.md).

Prototype: `prototype/`. Start steht in `prototype/README.md`.

## Spätere Meilensteine

- Phase 2: Website- & Support-Agent.
- Phase 3: Back-Office-Inbox (zuerst nur Entwürfe).
- Danach Telefonie und Produktisierung. Details in [docs/PLAN.md](./docs/PLAN.md) und [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## Arbeit am Prototype

```bash
cd prototype
npm start                 # Seed, drei Demo-Personas, Leitstand
SCENARIOS=all npm start   # alle Vorlagen
SCENARIOS=scn-012 npm start
```

- Leitstand: <http://127.0.0.1:3100>
- Jeder Start (und **Simulation neu starten**) seeden neu und spielen die gewählte Menge.
- Optional: `LLM_PROVIDER=openai` oder `anthropic` plus Schlüssel. Ohne Schlüssel bleibt der Stub. Die Video-Demo verwendet den Stub.
- Euro-Formel nur aus `seed/company.json` und sichtbar im Leitstand.
- Jede Agenthandlung gegen die Ground Truth der Vorlage bewerten.
- Leitstand-Sprache: Deutsch. Personas dürfen Dialekt, gebrochenes Deutsch oder Englisch schreiben.

## Stil

Der Prototype darf vorläufig editorial aussehen; das verbindliche Visual Design kommt aus `docs/design/`. Bis v1 gefilmt ist: kleine, lesbare Node-App, kein Framework-Wald.
