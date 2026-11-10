import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Disclaimer — Aurant Haper Simulator",
  description: "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.",
};

export default function Page() {
  return (
    <div className="mx-auto max-w-[768px] px-6 py-20">
      <h1 className="text-[32px] font-medium leading-10 tracking-[-0.02em]">Disclaimer</h1>
      <div className="mt-8 text-[16px] leading-6 text-[var(--op-muted)]">
        <>
      <p>Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.</p>
      <p className="mt-4">Do not treat tickets, bookings, euro figures or conversations as records of a real firm or of real people. Do not call the numbers or write the addresses. They are generated for demonstration and evaluation.</p>
    </>
      </div>
    </div>
  );
}
