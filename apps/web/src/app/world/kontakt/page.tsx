import { company } from "@aurant-haper/sim";
import { ContactForm } from "@/components/world/ContactForm";

export default function Page() {
  const c = company();
  return (
    <div className="grid gap-10 md:grid-cols-2">
      <div>
        <h1 className="text-[32px] font-medium">Kontakt</h1>
        <p className="mt-4">{c.street}, {c.plz} {c.city}</p>
        <p className="font-mono">{c.phone}</p>
        <p>{c.email}</p>
        <table className="mt-6 text-[16px]"><tbody>
          <tr><td className="pr-6">Mo–Do</td><td className="font-mono">07:30–17:00</td></tr>
          <tr><td>Fr</td><td className="font-mono">07:30–16:00</td></tr>
          <tr><td>Sa</td><td className="font-mono">08:00–12:00</td></tr>
          <tr><td>So</td><td>geschlossen</td></tr>
        </tbody></table>
        <div className="mt-8 aspect-video bg-[var(--w-petrol)] p-6 text-[var(--w-petrol-text)]">
          <p>Karte — Platzhalter. Kein echter Pin auf einem echten Haus.</p>
        </div>
      </div>
      <ContactForm />
    </div>
  );
}
