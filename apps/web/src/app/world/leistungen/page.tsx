import Link from "next/link";
import { publicServiceSlugs, services } from "@aurant-haper/sim";

export default function Page() {
  const list = services().filter((s) => publicServiceSlugs().includes(s.id));
  return (
    <div>
      <h1 className="text-[32px] font-medium">Leistungen</h1>
      <p className="mt-2 text-[20px] text-[var(--w-muted)]">Transparente Preise, feste Zeiten, kein Verkauf am Sonntagmorgen.</p>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {list.map((s) => (
          <article key={s.id} className="ah-lift border border-[var(--w-line)] bg-white p-6">
            <h2 className="font-medium">{s.name}</h2>
            <p className="mt-2 font-mono">{s.durationMin} min · {s.priceEur != null && s.priceEur > 0 ? `${s.priceEur} €` : "unverbindlich"}</p>
            <p className="mt-2 text-[14px] text-[var(--w-muted)]">{s.priceNote}</p>
            <div className="mt-4 flex gap-3">
              <Link href={`/world/leistungen/${s.id}`} className="text-[var(--w-copper)]">Details</Link>
              <Link href="/world/kontakt#form">Termin anfragen</Link>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
