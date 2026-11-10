import { company, employees } from "@aurant-haper/sim";
import { MonogramAvatar } from "@/components/ui/ui";

export default function Page() {
  const c = company();
  return (
    <div>
      <h1 className="text-[32px] font-medium">Ein fiktiver Meisterbetrieb in Weidenbruck am See.</h1>
      <p className="mt-4 max-w-[40em] text-[20px] leading-[30px]">{c.name} existiert nur in diesem Simulator. Die Personen, die Adresse und die Geschichte sind erfunden.</p>
      <p className="mt-4">Kalmenweg 8, 00012 Weidenbruck am See. Geschäftsführer Andreas Haller. Büroleitung Claudia Berg.</p>
      <p className="mt-6 text-[14px] text-[var(--w-muted)]">Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.</p>
      <div className="mt-10 grid grid-cols-2 gap-4 sm:grid-cols-4">
        {employees().map((e) => (
          <div key={e.id} className="flex items-center gap-3">
            <MonogramAvatar name={e.name} size={40} world />
            <div>
              <div className="font-medium">{e.name}</div>
              <div className="text-[13px] text-[var(--w-muted)]">{e.role}</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
