import type { Metadata } from "next";
import { Suspense } from "react";
import { Dashboard } from "@/components/app/Dashboard";

export const metadata: Metadata = { title: "Dashboard — Aurant Haper Simulator" };

export default function Page() {
  return (
    <Suspense fallback={<p className="text-[var(--op-muted)]">Loading the instrument…</p>}>
      <Dashboard />
    </Suspense>
  );
}
