import type { Metadata } from "next";
import { FAQ, company } from "@aurant-haper/sim";

export const metadata: Metadata = { title: "Häufige Fragen — Aurant Haper" };

export default function Page() {
  const c = company();
  return (
    <div>
      <h1 className="text-[32px] font-medium">Häufige Fragen</h1>
      <p className="mt-2 max-w-[40em] text-[20px] text-[var(--w-muted)]">
        Kurze Antworten von {c.name}. Der Website-Chat nutzt dieselben Texte und erfindet keine Preise.
      </p>
      <dl className="mt-8 divide-y divide-[var(--w-line)]">
        {FAQ.map((f) => (
          <div key={f.id} className="py-6">
            <dt className="text-[20px] leading-7">{f.q}</dt>
            <dd className="mt-2 text-pretty text-[16px] text-[var(--w-muted)]">{f.a}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
