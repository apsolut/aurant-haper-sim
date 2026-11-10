# Aurant Haper Simulator — Plan

Der Arbeitstitel lebt ausschließlich in [`seed/company.json`](../seed/company.json) (`company.name`) und wird vom Prototype re-exportiert. „Aurant“ ist ein eingetragenes EU-Wortzeichen der Klasse 9, HAPER GmbH existiert in Wien. Der Name bleibt tauschbar, ohne String-Jagd.

Aurant Haper GmbH ist ein **fiktiver** bayerischer Heizungs- und Sanitärbetrieb (Mittelstand, genau 40 Beschäftigte) mit Sitz in **Weidenbruck am See**, Landkreis Weidenbruck. Ort, Straßen, Vorwahl `04500` und die gesamte PLZ-Reihe `000xx` sind synthetisch und keine Zustellbezirke der Deutschen Post. Es gibt keine realen Anschriften. Jede Fläche trägt:

> Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.

Unternehmensbibel: [COMPANY.md](./COMPANY.md). Architektur: [ARCHITECTURE.md](./ARCHITECTURE.md). Szenarien: [SCENARIOS.md](./SCENARIOS.md). Leitstand-Kennzahlen: [DASHBOARD.md](./DASHBOARD.md). Visual Design: [design/](./design/).

## Wozu das gut ist

Schaufenster für Alecks „AI Agent Install“ und die FDE-/AI-Engineer-Position: Verkaufsdemo, Interviewstück, später möglicherweise ein Produkt („simulate your company before you deploy AI“). Die Demo muss zuerst überzeugend und aufzeichenbar sein.

Die spätere Agenten-Menükarte folgt dem AI Playbook (Website & Support, Lead-Qualifier & Booker, Back-Office-Inbox). In v1 ist nur der zweite Agent deployed.

## MVP = v1 (Demo, die als Video aufgezeichnet wird)

v1 ist der einzige verbindliche Umfang, bis das Video steht.

### 1. Geseedetes fiktives Unternehmen

- Genau **200** fiktive CRM-Kunden (Interessenten und Bestandskunden), deutsche Namen, nur synthetische Orte und PLZ, ein Teil absichtlich außerhalb des Gebiets.
- Genau **40** Beschäftigte, namentlich in der Unternehmensbibel.
- Leistungen und EUR-Preisliste, Anfahrtregel, Notdienstregeln — alles fest, ohne Preisspannen.
- Öffnungszeiten und das Einzugsgebiet 00010–00049.

### 2. Simulator

- Event-Clock mit festem Zeitraffer (siehe Architektur).
- **47** Szenariovorlagen in `seed/scenarios.json`, darunter acht Prompt-Injection-Varianten, Art. 15/17 DSGVO, Rechtsdrohungen, Dialekt, nicht-muttersprachliches Deutsch, Gasgeruch, Heizungsausfall, Wasserrohrbruch, Rechnungsstreite, Phishing, Doppel-Leads, außerhalb, Mitbewerber, BEG/KfW. Jede Vorlage hat Ground Truth, Eigentümer-Agent, Schwere und Rubrik.
- Die aufgezeichnete Demo spielt genau **drei** Default-Personas: Magdalena Huber (lokaler Lead), Torben Krüger (außerhalb, verärgert), Sepp Stadler (Dialekt, dann Injection/Art. 17). Jedes andere Szenario ist über dieselbe Engine startbar.
- Telefonie / VoiceGuard liegt außerhalb von v1.

### 3. Genau ein deployed Agent

**Lead-Qualifier + Terminbucher.** Werkzeuge: `lookupCustomer`, `checkServiceArea`, `proposeSlot`, `bookAppointment`, `escalate`. Default ist der Stub; ein echter LLM-Provider nur bei gesetztem `LLM_PROVIDER` und Schlüssel. Die Video-Demo verwendet den Stub.

Website-Support und Back-Office-Inbox sind spätere Phasen und erscheinen nicht als lebendige Agenten auf dem Leitstand.

### 4. Leitstand

Lokal, standbild- und video-fähig: Tickets, Buchungen, Fehler, Euro gespart (Formel sichtbar), Clock, Transcript der Personas, Fußtext. Inhalte und Definitionen in [DASHBOARD.md](./DASHBOARD.md).

### Erfolgskriterium v1

Ein Befehl startet den Prototype, die drei Default-Personas laufen, es gibt eine korrekte Buchung, eine korrekte Absage außerhalb, eine Eskalation der Injection, eine von null verschiedene Euro-Zahl, und der Leitstand lässt sich ohne Entschuldigung für fehlende Blöcke aufzeichnen. Zusätzlich startet `SCENARIOS=all` (oder eine ID-Liste) denselben Lauf mit beliebigen Vorlagen aus der JSON.

## Spätere Phasen (nicht MVP)

- Phase 2: Website- & Support-Agent, nur freigegebene Texte.
- Phase 3: Back-Office-Inbox, zuerst nur Entwürfe.
- Danach Telefonie, mehr Betrieb, Produktisierung.
- Öffentliches GitHub unter `apsolut`, sobald Alek das leere Repo anlegt und Zugriff gibt. Kein öffentlicher Push während der Cognigy-Arbeitszeit (Werktags tagsüber), außer er erlaubt es.

## Architektur in einem Satz

```
seed/company.json + seed/scenarios.json
  → CRM, Clock, Lead-Agent (Stub | Provider) + Werkzeuge
  → Grader (Ground Truth)
  → Leitstand
```

Kein Cognigy-Code, keine echten Personendaten, kein zweiter Stack an Begriffen.
