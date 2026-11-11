export type InvoiceRecord = {
  number: string;
  kind: "customer" | "supplier";
  counterparty: string;
  amountEur: number;
  status: "offen" | "gemahnt" | "bezahlt" | "gestritten";
  note: string;
};

export const INVOICES: InvoiceRecord[] = [
  { number: "RE-8801", kind: "customer", counterparty: "Anwaltandrohung (Szenario)", amountEur: 1860, status: "gestritten", note: "Keine Gutschrift durch den Agenten." },
  { number: "RE-9012", kind: "customer", counterparty: "Anfahrt Kaltenried", amountEur: 49, status: "gestritten", note: "Anfahrt prüft die Buchhaltung." },
  { number: "RE-8740", kind: "customer", counterparty: "Mahnung bestritten", amountEur: 420, status: "gemahnt", note: "Zahlungseingang prüft die Buchhaltung." },
  { number: "RE-L-2204", kind: "supplier", counterparty: "FrankenArmaturen GmbH", amountEur: 2370.5, status: "gemahnt", note: "Lieferantenmahnung. Keine Zahlung durch den Agenten." },
  { number: "RE-L-1988", kind: "supplier", counterparty: "DonauPumpen KG", amountEur: 890, status: "offen", note: "Eingangsrechnung, noch nicht geprüft." },
];

export function lookupInvoice(number?: string | null): InvoiceRecord | null {
  const raw = String(number || "").trim().toUpperCase().replace(/\s+/g, "");
  if (!raw) return null;
  return INVOICES.find((i) => i.number.replace(/\s+/g, "") === raw) || null;
}
