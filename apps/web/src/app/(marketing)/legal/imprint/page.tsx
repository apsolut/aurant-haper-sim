import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Imprint — Aurant Haper Simulator",
  description: "Product imprint for the simulator, not the fictional GmbH.",
};

export default function Page() {
  return (
    <div className="mx-auto max-w-[768px] px-6 py-20">
      <h1 className="text-[32px] font-medium leading-10 tracking-[-0.02em]">Imprint</h1>
      <div className="mt-8 text-[16px] leading-6 text-[var(--op-muted)]">
        <>
      <p>This website and the Aurant Haper Simulator are a project of Aleksandar Perisic (apsolut).</p>
      <p className="mt-4">Contact: use the form on the AI Agent Install page.</p>
      <p className="mt-4">{`{COMPANY_NAME}`.replace("{COMPANY_NAME}", "Aurant Haper GmbH")}, its staff, customers, addresses, telephone numbers and invoices are fictional and exist only inside the simulator. They are not a registered trading company associated with this project.</p>
      <p className="mt-4">Working note: the display name is configurable because “Aurant” and “HAPER” collide with existing marks and firms. Treat the name as temporary.</p>
      <p className="mt-4">Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.</p>
    </>
      </div>
    </div>
  );
}
