"use client";

import { useState } from "react";
import type { Snapshot } from "@/lib/types";
import { formatEuro } from "@/lib/format";

export function BeforeAfter({
  data,
  variant = "app",
}: {
  data: NonNullable<Snapshot["beforeAfter"]>;
  variant?: "app" | "landing";
}) {
  const [on, setOn] = useState(true);
  const side = on ? data.withAi : data.withoutAi;
  const metrics = [
    ["Response time", `${side.responseMinutes} min`, "Typical wait until a first reply."],
    ["Missed leads", String(side.missedLeads), "Bookable enquiries that did not get a slot that morning."],
    ["Overtime", `${side.overtimeHours} h`, "Handle time that spills after closing."],
    ["€ cost", formatEuro(side.costEur), "Modelled Innendienst cost for this week."],
  ] as const;
  return (
    <div className={variant === "landing" ? "" : "rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6"}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-semibold sm:text-[20px]">The same week, with and without the agents</h2>
          <p className="mt-1 max-w-[40em] text-[13px] text-[var(--op-muted)]">{data.notes}</p>
        </div>
        <div className="inline-flex rounded-[6px] border border-[var(--op-control-border)] p-1" role="group" aria-label="Before or after AI">
          <button
            type="button"
            className={`inline-flex min-h-11 items-center rounded-[4px] px-3 text-[13px] sm:h-9 sm:min-h-9 ${!on ? "bg-white/10" : "text-[var(--op-muted)]"}`}
            aria-pressed={!on}
            onClick={() => setOn(false)}
          >
            Without AI
          </button>
          <button
            type="button"
            className={`inline-flex min-h-11 items-center rounded-[4px] px-3 text-[13px] sm:h-9 sm:min-h-9 ${on ? "bg-white/10" : "text-[var(--op-muted)]"}`}
            aria-pressed={on}
            onClick={() => setOn(true)}
          >
            With AI agents
          </button>
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        {metrics.map(([label, value, tip]) => (
          <div key={label} title={tip} className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-raised)] px-4 py-5">
            <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--op-muted)]">{label}</div>
            <div className="mt-2 text-[28px] leading-8 tracking-[-0.02em] tabular-nums">{value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
