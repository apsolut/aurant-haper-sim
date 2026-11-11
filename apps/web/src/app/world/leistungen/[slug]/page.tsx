import Link from "next/link";
import { notFound } from "next/navigation";
import { publicServiceSlugs, services } from "@aurant-haper/sim";

const BODIES: Record<string, string> = {
  "beratung-waermepumpe": "Vor-Ort-Beratung zur Wärmepumpe, 90 Minuten. Die 89 € werden bei Auftrag verrechnet.",
  "wartung-gas-oel": "Jährliche Wartung für Gas- und Ölheizungen, 60 Minuten, 189 € inklusive 20 km Anfahrt.",
  "wartung-waermepumpe": "Wartung für Wärmepumpen, 75 Minuten, 249 € inklusive 20 km Anfahrt.",
  stoerung: "Störungsbeseitigung, 60 Minuten, 149 € zuzüglich Material und 49 € Anfahrt.",
  notdienst: "Notdienst nur für Bestandskunden, 90 Minuten, 229 €. Zuschlag 50–100 % nach 17 Uhr und am Wochenende. Bei Gasgeruch zuerst 112.",
  "bad-beratung": "Unverbindliche Beratung zur Bad-Sanierung, 90 Minuten, ohne Anfahrtspreis in der Beratung.",
  rohrreinigung: "Rohrreinigung und Verstopfung, 60 Minuten, 129 € zuzüglich Material.",
  "therme-austausch": "Aufmaß für den Austausch einer Gastherme, 75 Minuten. Angebot nach Aufmaß, kein Pauschalpreis auf dieser Seite.",
};

export function generateStaticParams() {
  return publicServiceSlugs().map((slug) => ({ slug }));
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const svc = services().find((s) => s.id === slug && publicServiceSlugs().includes(s.id));
  if (!svc) notFound();
  return (
    <div>
      <h1 className="text-[32px] font-medium">{svc.name}</h1>
      <p className="mt-2 font-mono">{svc.durationMin} Minuten · {svc.priceEur != null && svc.priceEur > 0 ? `${svc.priceEur} €` : "unverbindlich"}</p>
      <p className="mt-4 max-w-[40em] text-[18px] leading-7">{BODIES[svc.id]}</p>
      <Link href="/world/kontakt#form" className="mt-6 inline-flex h-11 items-center rounded-[4px] bg-[var(--w-copper)] px-4 text-white">Termin anfragen</Link>
    </div>
  );
}
