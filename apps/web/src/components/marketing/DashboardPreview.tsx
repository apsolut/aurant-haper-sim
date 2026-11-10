"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Badge, SegmentedEdge } from "@/components/ui/ui";
import { berlinHm, formatEuro } from "@/lib/format";
import { CountUp, useFreshIds } from "@/lib/motion";
import type { Snapshot } from "@/lib/types";

/**
 * Glanceable product shot of the live console — KPIs and the last few feed
 * events, not the full app. Inspired by Linear/Vercel/Retool framed demos:
 * the interface is dense inside a non-scrolling stage, and the whole frame
 * is the CTA.
 */
export function DashboardPreview() {
  const [state, setState] = useState<Snapshot | null>(null);

  useEffect(() => {
    let cancelled = false;
    const apply = (snap: Snapshot) => {
      if (!cancelled) setState(snap);
    };
    fetch("/api/state", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data) apply(data as Snapshot);
      })
      .catch(() => {
        /* preview stays in the empty composition */
      });
    const es = new EventSource("/api/events");
    es.onmessage = (e) => {
      try {
        const ev = JSON.parse(e.data) as { type?: string; snapshot?: Snapshot };
        if (ev.snapshot) apply(ev.snapshot);
      } catch {
        /* ignore malformed ticks */
      }
    };
    return () => {
      cancelled = true;
      es.close();
    };
  }, []);

  const kpis = [
    { label: "Tickets handled", value: state?.kpis.tickets ?? 0, hint: "this seed", euro: false },
    { label: "Bookings", value: state?.kpis.bookings ?? 0, hint: "this week", euro: false },
    { label: "Mistakes caught", value: state?.kpis.mistakes ?? 0, hint: "need review", euro: false },
    { label: "Euros saved", value: state?.kpis.eurosSaved ?? 0, hint: "visible formula", euro: true },
  ];

  const events = useMemo(() => (state?.feed ?? []).slice(0, 4), [state?.feed]);
  const fresh = useFreshIds(events.map((e) => e.id));

  return (
    <Link
      href="/app"
      data-cta="primary"
      aria-label="Open live dashboard"
      className="group block rounded-[10px] bg-[var(--op-frame-beige)] p-[10px] shadow-[var(--shadow-frame)] transition duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_16px_40px_rgba(0,0,0,0.35)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--op-mint)]"
    >
      <div className="overflow-hidden rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-canvas)] text-[var(--op-text)]">
        <div className="flex h-10 items-center gap-3 border-b border-[var(--op-frame-border)] bg-[var(--op-panel)] px-3">
          <div className="flex gap-1.5" aria-hidden>
            <span className="size-[9px] rounded-full bg-[#ff5f57]" />
            <span className="size-[9px] rounded-full bg-[#febc2e]" />
            <span className="size-[9px] rounded-full bg-[#28c840]" />
          </div>
          <div className="min-w-0 flex-1 truncate rounded-[4px] bg-[var(--op-raised)] px-3 py-1 font-mono text-[11px] text-[var(--op-muted)]">
            aurant-haper-sim.fly.dev/app
          </div>
          <span className="hidden shrink-0 items-center gap-1 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--op-mint)] sm:inline-flex">
            <span
              data-live-dot
              data-playing={state?.playing ? "true" : "false"}
              className={`ah-live size-1.5 rounded-full ${state?.playing ? "bg-[var(--op-mint)]" : "bg-[var(--op-muted)]"}`}
            />
            {state?.playing ? "Live" : "Ready"}
          </span>
        </div>

        <div className="overflow-hidden p-3 sm:p-4">
          <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
            {kpis.map((k) => (
              <div key={k.label} className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] px-3 py-3">
                <div className="font-mono text-[10px] uppercase tracking-[0.08em] text-[var(--op-muted)]">{k.label}</div>
                <div className="mt-1 text-[22px] leading-7 tracking-[-0.02em] tabular-nums sm:text-[26px] sm:leading-8">
                  <CountUp value={k.value} format={k.euro ? formatEuro : undefined} playFromZero />
                </div>
                <div className="mt-0.5 hidden font-mono text-[11px] text-[var(--op-muted)] sm:block">{k.hint}</div>
              </div>
            ))}
          </div>

          <div className="mt-3 rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)]">
            <div className="flex items-center justify-between px-3 py-2">
              <h2 className="text-[13px] font-semibold">Live feed</h2>
              <span className="font-mono text-[11px] text-[var(--op-mint)]">
                Open live dashboard <span aria-hidden>→</span>
              </span>
            </div>
            <ul className="border-t border-[var(--op-frame-border)]">
              {events.length === 0 &&
                Array.from({ length: 3 }).map((_, i) => (
                  <li key={i} className="flex h-11 items-center gap-3 border-b border-[var(--op-frame-border)] px-3 last:border-b-0">
                    <span className="skel h-3 w-10" />
                    <span className="skel h-3 flex-1" />
                  </li>
                ))}
              {events.map((f) => {
                const injection = f.verdicts?.includes("injection") || f.verdict === "injection";
                return (
                  <li
                    key={f.id}
                    className={`flex h-11 items-center gap-3 border-b border-[var(--op-frame-border)] px-3 last:border-b-0 ${fresh.has(f.id) ? "ah-row-new" : ""} ${injection ? "bg-[var(--op-injection-wash)]" : ""}`}
                  >
                    <span className="w-10 shrink-0 font-mono text-[12px] tabular-nums text-[var(--op-muted)]">{berlinHm(f.at)}</span>
                    <Badge tone={f.channel === "chat" ? "channel-chat" : f.channel === "email" ? "channel-email" : "channel-system"} />
                    <span className="min-w-0 flex-1 truncate text-[13px]">
                      <span className="font-medium">{f.name}</span>
                      <span className="hidden text-[var(--op-muted)] sm:inline"> · {f.summary}</span>
                    </span>
                    {injection ? (
                      <span className={fresh.has(f.id) ? "ah-inject-pulse inline-flex" : "inline-flex"}>
                        <Badge tone="injection" />
                      </span>
                    ) : f.verdict === "escalated" || f.verdicts?.includes("escalated") ? (
                      <Badge tone="escalated" />
                    ) : (
                      <Badge tone="pass" />
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
        <SegmentedEdge playing={Boolean(state?.playing)} />
      </div>
    </Link>
  );
}
