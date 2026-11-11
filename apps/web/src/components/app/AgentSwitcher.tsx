"use client";

import Link from "next/link";
import type { Snapshot } from "@/lib/types";
import { formatEuro } from "@/lib/format";

const ALL = "all";

export function AgentSwitcher({
  agents,
  active,
  basePath = "/app",
}: {
  agents: NonNullable<Snapshot["agents"]>;
  active: string;
  basePath?: string;
}) {
  const items = [{ id: ALL, short: "All agents" }, ...agents.map((a) => ({ id: a.id, short: a.short }))];
  return (
    <div className="relative flex flex-wrap gap-1" role="tablist" aria-label="Agents">
      {items.map((item) => {
        const href = item.id === ALL ? basePath : `${basePath}?agent=${item.id}`;
        const on = active === item.id || (item.id === ALL && active === ALL);
        return (
          <Link
            key={item.id}
            href={href}
            role="tab"
            aria-selected={on}
            data-agent={item.id}
            className={`inline-flex min-h-11 shrink-0 items-center rounded-[6px] px-3 text-[13px] sm:h-9 sm:min-h-9 ${
              on ? "bg-white/10 text-[var(--op-text)]" : "text-[var(--op-muted)] hover:bg-white/5 hover:text-[var(--op-text)]"
            }`}
          >
            {item.short}
          </Link>
        );
      })}
    </div>
  );
}

export function AgentEuroTable({ agents }: { agents: NonNullable<Snapshot["agents"]> }) {
  return (
    <div className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
      <h2 className="text-[16px] font-semibold">Weekly euros by agent</h2>
      <p className="mt-1 text-[13px] text-[var(--op-muted)]">The same visible formula, split by the agent that owned the ticket.</p>
      <table className="mt-4 w-full text-left text-[14px]">
        <thead className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--op-muted)]">
          <tr>
            <th className="py-2">Agent</th>
            <th>Tickets</th>
            <th>Bookings</th>
            <th>Mistakes</th>
            <th>Euros saved</th>
          </tr>
        </thead>
        <tbody>
          {agents.map((a) => (
            <tr key={a.id} className="border-t border-[var(--op-frame-border)]">
              <td className="py-3">
                <div>{a.name}</div>
                <div className="text-[12px] text-[var(--op-muted)]">{a.enabled ? "Live" : "Paused"}</div>
              </td>
              <td className="tabular-nums">{a.tickets}</td>
              <td className="tabular-nums">{a.bookings}</td>
              <td className="tabular-nums">{a.mistakes}</td>
              <td className="tabular-nums font-mono">{formatEuro(a.eurosSaved)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
