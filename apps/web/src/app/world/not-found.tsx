import Link from "next/link";
import { company } from "@aurant-haper/sim";

export default function NotFound() {
  const name = company().name;
  return (
    <div>
      <h1 className="text-[32px] font-medium">Diese Seite gibt es nicht.</h1>
      <p className="mt-4">Die Adresse gehört nicht zu {name} — und auch nicht zum Simulator.</p>
      <div className="mt-6 flex gap-3">
        <Link href="/world">Zur Startseite</Link>
        <Link href="/world/leistungen">Zu den Leistungen</Link>
        <Link href="/app">Zum Simulator-Dashboard</Link>
      </div>
    </div>
  );
}
