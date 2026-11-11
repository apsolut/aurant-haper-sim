"use client";

import { CATCHMENT_TOWNS } from "@aurant-haper/sim/voice-public";

export function CatchmentMap({
  townId,
  technicianName,
  booked,
}: {
  townId?: string;
  technicianName?: string;
  booked?: boolean;
}) {
  const workshop = CATCHMENT_TOWNS.find((t) => "workshop" in t && t.workshop) || CATCHMENT_TOWNS[0];
  const dest = CATCHMENT_TOWNS.find((t) => t.id === townId);
  return (
    <div className="rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[16px] font-semibold">Catchment map</h2>
        <p className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--op-muted)]">Fictional towns, not a real map</p>
      </div>
      <svg viewBox="0 0 100 90" className="mt-3 h-auto w-full text-[var(--op-text)]" role="img" aria-label="Fictional catchment around Weidenbruck am See">
        <rect width="100" height="90" fill="var(--op-raised)" />
        <path d="M8 20 C 20 8, 40 10, 52 18 C 70 12, 88 16, 94 30 C 96 50, 90 70, 74 82 C 50 88, 24 84, 10 68 C 4 50, 4 32, 8 20 Z" fill="none" stroke="var(--op-frame-border)" strokeWidth="0.8" />
        <path d="M12 22 C 28 16, 48 22, 58 30 C 50 48, 40 62, 28 72 C 16 60, 10 40, 12 22 Z" fill="color-mix(in srgb, var(--op-mint) 12%, transparent)" stroke="var(--op-mint)" strokeWidth="0.5" strokeDasharray="1.5 1" />
        {dest && booked && (
          <line x1={workshop.x} y1={workshop.y} x2={dest.x} y2={dest.y} stroke="var(--op-mint)" strokeWidth="0.7" strokeDasharray="1.2 0.8">
            <animate attributeName="stroke-dashoffset" from="24" to="0" dur="1.6s" repeatCount="indefinite" />
          </line>
        )}
        {CATCHMENT_TOWNS.map((t) => (
          <g key={t.id}>
            <circle cx={t.x} cy={t.y} r={t.id === townId ? 2.2 : 1.4} fill={t.inArea ? "var(--op-mint)" : "var(--op-warn)"} />
            <text x={t.x + 2.4} y={t.y - 1.6} fontSize="3.2" fill="currentColor">
              {t.name}
            </text>
          </g>
        ))}
      </svg>
      <p className="mt-2 text-[13px] text-[var(--op-muted)]">
        {booked && dest
          ? `${technicianName || "A technician"} is routed from the workshop to ${dest.name}.`
          : "In-area towns sit inside the dashed mint line. Hafenstedt is outside, on purpose."}
      </p>
    </div>
  );
}
