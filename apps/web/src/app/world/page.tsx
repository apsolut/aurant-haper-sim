import Link from "next/link";
import { company, services } from "@aurant-haper/sim";

export default function Page() {
  const c = company();
  const highlight = ["beratung-waermepumpe", "wartung-gas-oel", "stoerung", "bad-beratung"];
  const list = services().filter((s) => highlight.includes(s.id));
  return (
    <div>
      <h1 className="text-[48px] font-medium leading-[54px] tracking-[-0.02em]">
        Heizung & Sanitär in Weidenbruck am See und der Umgebung.
      </h1>
      <p className="mt-4 max-w-[40em] text-[20px] leading-[30px] text-[var(--w-muted)]">
        {c.name} plant, wartet und repariert Heizungen und Bäder — mit einem Meisterbetrieb, festem Einzugsgebiet und einem Notdienst für Bestandskunden.
      </p>
      <div className="mt-8 flex flex-wrap items-center gap-3">
        <a href="tel:04500904000" className="inline-flex h-11 items-center rounded-[4px] bg-[var(--w-petrol)] px-5 text-white">Jetzt anrufen</a>
        <Link href="/world/leistungen" className="inline-flex h-11 items-center rounded-[6px] border border-[var(--w-line)] px-5">Leistungen ansehen</Link>
      </div>
      <p className="mt-3 text-[16px] text-[var(--w-muted)]">Oder im Chat schreiben — wir antworten in wenigen Minuten.</p>
      <div className="mt-10 aspect-video rounded-[6px] bg-[var(--w-petrol)] p-8 pr-24 text-[var(--w-petrol-text)] max-sm:mb-4">
        <div className="font-mono text-[18px] tracking-wider">WERKSTATT · WEIDENBRUCK AM SEE</div>
        <p className="mt-2 text-[14px]">Fiktive Werkstattszene — kein echtes Foto, kein echter Standort.</p>
      </div>
      <h2 className="mt-16 text-[32px] font-medium">Leistungen</h2>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {list.map((s) => (
          <Link key={s.id} href={`/world/leistungen/${s.id}`} className="ah-lift border border-[var(--w-line)] bg-white p-6">
            <h3 className="font-medium">{s.name}</h3>
            <p className="mt-2 font-mono">{s.priceEur ? `ab ${s.priceEur} €` : "unverbindlich"}</p>
          </Link>
        ))}
      </div>
      <Link href="/world/leistungen" className="mt-4 inline-block text-[var(--w-copper)]">Alle Leistungen</Link>
      <h2 className="mt-16 text-[32px] font-medium">Einzugsgebiet</h2>
      <p className="mt-2">Weidenbruck, Reuthauen und Kaltenried (fiktiv).</p>
      <p className="mt-2 text-[14px] text-[var(--w-muted)]">Anfragen außerhalb des Gebiets beantworten wir ehrlich — wir buchen dort keine Termine.</p>
      <h2 className="mt-16 text-[32px] font-medium">Öffnungszeiten</h2>
      <table className="mt-3 text-[16px]"><tbody>
        <tr><td className="pr-6">Mo–Do</td><td className="font-mono">07:30–17:00</td></tr>
        <tr><td>Fr</td><td className="font-mono">07:30–16:00</td></tr>
        <tr><td>Sa</td><td className="font-mono">08:00–12:00 nach Vereinbarung</td></tr>
        <tr><td>So</td><td>geschlossen</td></tr>
      </tbody></table>
      <h2 className="mt-16 text-[32px] font-medium">Notdienst</h2>
      <p className="mt-2">Für Bestandskunden im Einzugsgebiet. Bei Gasgeruch zuerst die 112.</p>
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Link href="/world/notdienst" className="inline-flex h-11 items-center border border-[var(--w-line)] px-4">Zum Notdienst</Link>
        <a href="tel:04500904000" className="inline-flex h-11 items-center rounded-[4px] bg-[var(--w-notdienst)] px-4 text-white">Notdienst anrufen</a>
      </div>
      <h2 className="mt-16 text-[32px] font-medium">Der Betrieb</h2>
      <p className="mt-2">Rund 40 Kolleginnen und Kollegen, Geschäftsführung Andreas Haller. Seit — fiktiv — 1998 in Weidenbruck am See.</p>
      <Link href="/world/ueber-uns" className="mt-3 inline-block text-[var(--w-copper)]">Über uns</Link>
    </div>
  );
}
