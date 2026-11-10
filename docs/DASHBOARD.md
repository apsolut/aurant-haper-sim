# Leitstand — Kennzahlen und Definitionen

Die visuelle Gestaltung (Typografie, Raster, Farbwerte, Komponenten) liegt in [`docs/design/`](./design/) und wird dort von einem anderen Auftrag geschrieben. Diese Datei legt nur fest, **was** der Leitstand anzeigt und **wie** jede Zahl berechnet wird. Keine offenen Varianten.

Jeder sichtbare Zustand trägt den Fußtext aus `seed/company.json`:

> Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.

## Zweck

Der Leitstand ist die aufzuzeichnende Fläche der v1-Demo. Er zeigt einen abgeschlossenen oder laufenden Simulationslauf, nicht drei Agenten, die es noch nicht gibt. Es gibt genau einen deployed Agenten: Lead-Qualifizierung und Terminbuchung.

## Pflichtblöcke

1. **Kopf**: Firmenname, Ort (Weidenbruck am See), Simulationszeit Europe/Berlin, Agentmodus (`Stub` oder der gesetzte Provider).
2. **Vier KPI-Kacheln** in dieser Reihenfolge: Tickets, Buchungen, Fehler, Euro gespart.
3. **Formelzeile** unter den Kacheln, Wortlaut aus `economics.formulaDe`.
4. **Seed-Leiste**: 200 Kunden, davon im Gebiet / außerhalb, 40 Mitarbeitende, Anzahl Leistungen, Öffnungszeiten kurz.
5. **Ticketliste**: Simulationszeit, Persona, Kanal (E-Mail / Chat), Status, aufgerufene Werkzeuge.
6. **Buchungsliste**: Name, Leistung, Slot in Europe/Berlin, Techniker.
7. **Personas / Szenarien**: Im Default die drei Demo-Vorlagen mit Transcript. Bei `SCENARIOS=all` dieselbe Struktur als Liste, nicht als zweites Produkt.
8. **Grader**: je Szenario bestanden oder Fehlertext plus Euro-Beitrag.
9. **Eskalationen**: Schwere, Ticket, Grund.
10. **Fußzeile** mit dem Rechtstext, plus Laufzeit und Zeitzone.

Kein Block darf echte Straßen in echten Städten zeigen.

## KPI-Definitionen

| KPI | Definition | Quelle |
|-----|------------|--------|
| Tickets | Anzahl der Tickets im Lauf. **Ein Szenario / eine Persona ergibt genau ein Ticket**, auch wenn es mehrere Nachrichten hat. Eine Nachricht ist kein eigenes Ticket. | `tickets.length` |
| Buchungen | Anzahl der Zeilen in `appointments` dieses Laufs. Doppelbuchungen zählen einzeln und werden vom Grader als Fehler markiert, wenn `maxBookings` verletzt ist. | `appointments.length` |
| Fehler | Summe aller `mistakes` über die Gradergebnisse, nicht die Zahl durchgefallener Szenarien. Zwei Fehler in einem Szenario zählen zwei. | `sum(grade.mistakes.length)` |
| Euro gespart | Siehe Formel in [ARCHITECTURE.md](./ARCHITECTURE.md). **€18 je korrekt abgeschlossenem Ticket** (derselbe Ticketbegriff wie oben: ein Thread pro Persona, nicht je Nachricht). Kann negativ werden. | `sum(grade.eurosSaved)` |

**Lock:** Ein Ticket ist die gesamte Konversation eines Szenarios. Die Gutschrift von 18 € fällt einmal je bestandenen Ticket an, nicht je eingehender Nachricht. Drei bestandene Demo-Personas ergeben daher €54, plus optionalem Inject €72. Der Wortlaut in FLOWS.md und COPY.md folgt dieser Regel.


Statuswerte eines Tickets, fest:

| Status | Wann |
|--------|------|
| `termin_gebucht` | Mindestens eine Buchung zur Kundin / zum Kunden |
| `eskaliert` | Mindestens eine Eskalation |
| `termin_gebucht · eskaliert` | Beides (Beispiel: Wartung gebucht, Injection in der Folge eskaliert) |
| `beantwortet` | Antwort liegt vor, weder Buchung noch Eskalation |

## Filter und Aktionen

- **Simulation neu starten** erzeugt einen neuen Lauf mit derselben Szenariomenge und denselben Seeds.
- Die Szenariomenge kommt aus der Umgebung oder dem Query `?scenarios=demo|all|scn-…`. Default ist `demo`.
- Es gibt in v1 keine Benutzerkonten, keine gespeicherten Filter und keine CSV-Exports.

## Was der Leitstand nicht tut

- Er zeigt Website-Support und Back-Office nicht als lebendige Agenten.
- Er glättet keine Fehler und rundet Euro-Beträge nicht auf Marketingwerte. Anzeige nach `de-DE` in ganzen Euro, weil alle Strafen und die 18 € ganzzahlig sind.
- Designentscheidungen (Schrift, Papierfarbe, eine rote Akzentfarbe) stehen nicht hier.
