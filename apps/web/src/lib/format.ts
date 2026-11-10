export function formatEuro(n: number): string {
  const sign = n < 0 ? "−" : "";
  return `${sign}€${Math.abs(Math.round(n))}`;
}

export function formatEuroSigned(n: number): string {
  if (n > 0) return `+€${Math.round(n)}`;
  if (n < 0) return `−€${Math.abs(Math.round(n))}`;
  return "€0";
}

export function berlinHm(iso: string): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/Berlin",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}
