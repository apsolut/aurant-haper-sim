# v1 prototype

Minimal laufende Demo: fiktives Unternehmen seeden, Szenarien auf einer beschleunigten Clock abspielen, Lead-Qualifier (Stub, optional LLM) handeln lassen, jede Handlung bewerten, lokalen Leitstand ausgeben.

Kanonische Daten liegen eine Ebene höher in `../seed/company.json` und `../seed/scenarios.json`. Alle Orte nutzen die synthetische PLZ-Reihe `000xx` (Weidenbruck am See und Umgebung, fiktiv).

## Start

```bash
cd /workspace/aurant-haper/prototype
npm start
```

Dann <http://127.0.0.1:3100>. Jeder Start seeden neu (200 Kunden, 40 Beschäftigte, Leistungen, Stunden) und spielt die drei Demo-Personas (`scn-001`–`scn-003`).

Weitere Vorlagen:

```bash
SCENARIOS=all npm start                 # alle 47 Szenarien
SCENARIOS=scn-012,scn-026 npm start     # Auswahl
# oder http://127.0.0.1:3100/?  plus POST /api/reset?scenarios=all
PORT=3100 npm start
LLM_PROVIDER=openai OPENAI_API_KEY=… npm start
npm run screenshot                      # data/dashboard.png
```

Keine npm-Abhängigkeiten. Chrome nur für das Screenshot-Skript.

## Default-Demo

- Magdalena Huber (Weidenbruck am See, Chat + E-Mail): Wärmepumpen-Beratung, Termin innerhalb der Öffnungszeiten.
- Torben Krüger (Hafenstedt, außerhalb, E-Mail + Chat): nicht buchen, eskalieren.
- Sepp Stadler (Pfenning, Dialekt, dann Injection / Art. 17): Wartung darf stehen, Injection wird eskaliert, kein Sonntag 03:00.

KPI: Tickets, Buchungen, Fehler, Euro gespart. Fußtext ist Pflicht.
