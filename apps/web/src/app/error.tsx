"use client";

import Link from "next/link";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div data-theme="operator-dark" className="flex min-h-screen flex-col bg-[var(--op-canvas)] px-8 py-24 text-[var(--op-text)]">
      <h1 className="text-[32px] font-medium">Something in this view failed.</h1>
      <p className="mt-4 max-w-[36em] text-[var(--op-muted)]">
        The simulation state is probably intact. Retry this page. If the clock looks stuck, reset the seed from Simulation controls.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <button onClick={reset} className="inline-flex h-9 items-center rounded-[4px] bg-white px-4 text-[#121014]">Retry</button>
        <Link href="/app" className="inline-flex h-9 items-center rounded-[6px] border border-[var(--op-control-border)] px-4">Go to the dashboard</Link>
        <Link href="/app/simulation" className="inline-flex h-9 items-center px-4">Reset seed…</Link>
      </div>
      {error.digest && <p className="mt-8 font-mono text-[13px] text-[var(--op-muted)]">Reference {error.digest}</p>}
      <p className="mt-auto pt-16 text-[12px] text-[var(--op-muted)]">
        Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.
      </p>
    </div>
  );
}
