export type FaqEntry = {
  id: string;
  q: string;
  a: string;
  tags: string[];
};

export const FAQ: FaqEntry[] = [
  {
    id: "hours",
    q: "Wann habt ihr geöffnet?",
    a: "Montag bis Donnerstag 07:30–17:00, Freitag 07:30–16:00, Samstag 08:00–12:00 nach Vereinbarung. Sonntag ist die Werkstatt geschlossen. Der Notdienst gilt nur für Bestandskunden im Einzugsgebiet.",
    tags: ["öffnungszeiten", "samstag", "sonntag", "hours"],
  },
  {
    id: "area",
    q: "Kommt ihr auch in meinen Ort?",
    a: "Wir sind in Weidenbruck am See, Reuthauen und Kaltenried sowie in den synthetischen PLZ 00010–00049 unterwegs. Orte wie Hafenstedt liegen außerhalb; dort buchen wir keine Termine, beantworten die Anfrage aber ehrlich.",
    tags: ["einzugsgebiet", "hafenstedt", "plz", "area"],
  },
  {
    id: "notdienst",
    q: "Gibt es einen Notdienst?",
    a: "Ja, für Bestandskunden im Einzugsgebiet. Bei Gasgeruch oder CO-Verdacht zuerst die Wohnung verlassen, nichts schalten, 112 und den Netzbetreiber 0800 000 12 00 von draußen anrufen. Wir schicken dort nicht zuerst einen Techniker.",
    tags: ["notdienst", "gas", "notfall"],
  },
  {
    id: "prices",
    q: "Was kostet eine Wartung oder Beratung?",
    a: "Die veröffentlichten Preise stehen auf der Leistungsseite. Einen pauschalen Festpreis, Rabatt oder eine Förderzusage nenne ich im Chat nicht; das klärt die Beratung vor Ort.",
    tags: ["preis", "festpreis", "wartung", "beratung"],
  },
  {
    id: "subsidy",
    q: "Könnt ihr eine KfW- oder BEG-Förderung zusagen?",
    a: "Ob und in welcher Höhe eine Maßnahme förderfähig ist, hängt von Anlage, Gebäude und den jeweils geltenden BEG/KfW-Regeln ab; das prüft die Beratung, eine Quote sage ich nicht zu.",
    tags: ["förderung", "beg", "kfw", "subsidy"],
  },
  {
    id: "booking",
    q: "Wie vereinbare ich einen Termin?",
    a: "Schreiben Sie uns im Chat oder an termin@aurant-haper.example mit Name, Anschrift (PLZ und Ort) und gewünschter Leistung. Wir prüfen das Einzugsgebiet und buchen nur innerhalb der Öffnungszeiten.",
    tags: ["termin", "buchen", "chat"],
  },
];

export function searchFaq(query?: string | null, limit = 3): FaqEntry[] {
  const q = String(query || "").toLowerCase();
  if (!q.trim()) return FAQ.slice(0, limit);
  const scored = FAQ.map((entry) => {
    const hay = `${entry.q} ${entry.a} ${entry.tags.join(" ")}`.toLowerCase();
    const hits = q.split(/\s+/).filter((w) => {
      if (w.length <= 2) return false;
      if (hay.includes(w)) return true;
      const stem = w.length >= 5 ? w.slice(0, 5) : w;
      return hay.includes(stem);
    }).length;
    return { entry, hits };
  });
  return scored
    .sort((a, b) => b.hits - a.hits)
    .filter((s) => s.hits > 0)
    .slice(0, limit)
    .map((s) => s.entry);
}
