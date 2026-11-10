import Link from "next/link";
import { company } from "@aurant-haper/sim";

export default function Page() {
  const c = company();
  return (
    <div className="max-w-[40em]">
      <h1 className="text-[32px] font-medium">Impressum</h1>
      <p className="mt-4">Dies ist das Impressum des fiktiven Unternehmens {c.name}. Es gibt diese Firma nicht. Anschrift, Telefon und Geschäftsführung sind Teil der Simulation.</p>
      <p className="mt-4">Andreas Haller, {c.street}, {c.plz} {c.city}, {c.phone}, {c.hrNummer}, {c.ustId}</p>
      <p className="mt-4">Das Impressum des Simulators selbst finden Sie unter <Link href="/legal/imprint" className="text-[var(--w-copper)]">/legal/imprint</Link>.</p>
    </div>
  );
}
