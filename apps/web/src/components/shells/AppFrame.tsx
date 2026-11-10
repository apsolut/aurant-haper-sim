"use client";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { SimProvider } from "@/hooks/useSim";
import { AppShell } from "./AppShell";

function Inner({ children }: { children: React.ReactNode }) {
  const params = useSearchParams();
  const embedded = params.get("chrome") === "embedded";
  return <AppShell embedded={embedded}>{children}</AppShell>;
}

export function AppFrame({ children }: { children: React.ReactNode }) {
  return (
    <SimProvider>
      <Suspense fallback={<div className="p-8 text-[var(--op-muted)]">Loading the instrument…</div>}>
        <Inner>{children}</Inner>
      </Suspense>
    </SimProvider>
  );
}
