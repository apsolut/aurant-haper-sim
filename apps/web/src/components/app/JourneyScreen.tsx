"use client";

import { useMemo, useState } from "react";
import { JOURNEY_TEMPLATE, playJourney, type JourneyState } from "@aurant-haper/sim/journey";
import { Badge, Button, Eyebrow } from "@/components/ui/ui";
import { CatchmentMap } from "@/components/app/CatchmentMap";

export function JourneyScreen() {
  const [journey, setJourney] = useState<JourneyState>(JOURNEY_TEMPLATE);
  const played = journey.played;
  return (
    <div>
      <Eyebrow>CROSS-CHANNEL MEMORY</Eyebrow>
      <h1 className="mt-2 text-[32px] font-medium leading-10">One customer, four channels, finished work</h1>
      <p className="mt-2 max-w-[46em] text-[var(--op-muted)]">
        Magdalena Huber writes on Monday, calls on Tuesday, chats on Wednesday, and pings a WhatsApp-style channel the same afternoon. The agent does not ask her to repeat herself. The work completes: a slot, a technician route, a simulated part order, an invoice draft, and a German approval request over 1.500 €. This walkthrough is scripted against the same CRM; it is labelled as a played journey, not a live multi-day clock.
      </p>
      <div className="mt-6">
        <Button iconRight={false} onClick={() => setJourney(playJourney())}>Play the journey</Button>
      </div>
      <ol className="mt-8 space-y-4">
        {journey.timeline.map((ev) => (
          <li key={ev.id} className={`rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-5 ${played ? "" : "opacity-80"}`}>
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone={ev.channel === "phone" ? "channel-phone" : ev.channel === "chat" ? "channel-chat" : ev.channel === "email" ? "channel-email" : ev.channel === "whatsapp" ? "channel-whatsapp" : "channel-system"} />
              <span className="font-mono text-[12px] text-[var(--op-muted)]">{ev.day}</span>
            </div>
            <h2 className="mt-2 text-[18px] font-medium">{ev.title}</h2>
            <p className="mt-2 text-[15px] leading-6">{ev.body}</p>
            <p className="mt-2 text-[13px] text-[var(--op-mint)]">Memory: {ev.memory}</p>
          </li>
        ))}
      </ol>
      {played && (
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <CatchmentMap townId={journey.dispatchTown} technicianName={journey.appointment?.technician} booked />
          <div className="rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6 text-[14px]">
            <p>Appointment: {journey.appointment?.service} · {journey.appointment?.when} · {journey.appointment?.technician}</p>
            <p className="mt-2">Part: {journey.partOrder?.sku} via {journey.partOrder?.supplier} — {journey.partOrder?.status}.</p>
            <p className="mt-2">Invoice {journey.invoice?.number}: {journey.invoice?.amountEur} € ({journey.invoice?.status}).</p>
            <p className="mt-2">Approval ({journey.approval?.thresholdEur} € threshold): {journey.approval?.status}.</p>
            <blockquote className="mt-3 border-l-2 border-[var(--op-mint)] pl-3 text-[13px] text-[var(--op-muted)]">{journey.approval?.askedIn}</blockquote>
          </div>
        </div>
      )}
      <section className="mt-12">
        <h2 className="text-[20px] font-medium">OpenTelemetry-style trace</h2>
        <p className="mt-2 text-[14px] text-[var(--op-muted)]">A span tree for this journey. It is structured like an OTel trace; it is not exported to a third-party collector in this demo.</p>
        <TraceTree spans={journey.spans} />
      </section>
    </div>
  );
}

function TraceTree({ spans, depth = 0 }: { spans: JourneyState["spans"]; depth?: number }) {
  const rows = useMemo(() => spans, [spans]);
  return (
    <ul className={depth ? "mt-2 space-y-2 border-l border-[var(--op-frame-border)] pl-4" : "mt-4 space-y-2"}>
      {rows.map((s) => (
        <li key={s.id} className="font-mono text-[13px]">
          <span className="text-[var(--op-mint)]">{s.name}</span>
          <span className="text-[var(--op-muted)]"> · {s.detail}</span>
          {s.children && <TraceTree spans={s.children} depth={depth + 1} />}
        </li>
      ))}
    </ul>
  );
}
