"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Badge, Button, EmptyState, Toolbar } from "@/components/ui/ui";
import { useSim } from "@/hooks/useSim";
import { formatEuroSigned } from "@/lib/format";
import type { TraceStep } from "@/lib/types";

const TONE: Record<string, string> = {
  ok: "border-[color-mix(in_srgb,var(--op-mint)_35%,transparent)]",
  warn: "border-[color-mix(in_srgb,var(--op-orange)_45%,transparent)]",
  bad: "border-[color-mix(in_srgb,var(--op-error)_45%,transparent)]",
  neutral: "border-[var(--op-frame-border)]",
};

export function TraceTimeline({ steps, sharePath }: { steps: TraceStep[]; sharePath?: string }) {
  if (!steps.length) return <p className="text-[var(--op-muted)]">No trace steps yet.</p>;
  return (
    <ol className="relative space-y-3 border-l border-[var(--op-frame-border)] pl-6">
      {steps.map((step) => (
        <li key={step.id} className={`rounded-[6px] border bg-[var(--op-panel)] p-4 ${TONE[step.tone || "neutral"]}`}>
          <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--op-mint)]">{step.kind}</div>
          <h3 className="mt-1 text-[16px] font-medium">{step.title}</h3>
          {step.detail && <p className="mt-1 whitespace-pre-wrap text-[14px] text-[var(--op-muted)]">{step.detail}</p>}
          {step.kind === "inbound" && step.data != null && (
            <pre className="mt-3 max-h-48 overflow-auto whitespace-pre-wrap rounded-[4px] bg-[var(--op-raised)] p-3 font-mono text-[12px]">
              {String((step.data as { body?: string }).body || "")}
            </pre>
          )}
          {step.kind === "tool" && step.data != null && (
            <pre className="mt-3 max-h-56 overflow-auto rounded-[4px] bg-[var(--op-raised)] p-3 font-mono text-[12px]">
              {JSON.stringify(step.data, null, 2)}
            </pre>
          )}
          {step.kind === "reply" && (
            <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap rounded-[4px] bg-[var(--op-raised)] p-3 text-[14px]">
              {String((step.data as { reply?: string })?.reply || step.detail || "")}
            </pre>
          )}
        </li>
      ))}
      {sharePath && <li className="sr-only">Shareable at {sharePath}</li>}
    </ol>
  );
}

export function TraceScreen() {
  const { state, setToast } = useSim();
  const params = useParams<{ actionId: string }>();
  if (!state) return null;
  const ticket = state.tickets.find((t) => t.id === params.actionId);
  if (!ticket) return <EmptyState title="This trace is not in the current seed." body="Reset the seed or open a ticket from the live feed." />;
  const grade = state.grades?.results.find((r) => r.personaId === ticket.personaId);
  const agent = state.agents?.find((a) => a.id === ticket.agentId);
  const steps = ticket.trace || [];
  const json = JSON.stringify({ ticket, grade, trace: steps }, null, 2);
  const share = typeof window !== "undefined" ? `${window.location.origin}/app/traces/${ticket.id}` : `/app/traces/${ticket.id}`;
  return (
    <div>
      <div className="text-[13px] text-[var(--op-muted)]">
        <Link href="/app/inbox">Inbox</Link> / <Link href={`/app/inbox/${ticket.id}`}>{ticket.personaName}</Link> / Trace
      </div>
      <h1 className="mt-2 text-[32px] font-medium">Agent action trace</h1>
      <p className="text-[var(--op-muted)]">
        {agent?.name || "Agent"} · {state.agentModeLabel} · {ticket.id}
      </p>
      <Toolbar className="mt-4">
        <Button variant="secondary" href={`/app/inbox/${ticket.id}`} iconRight={false}>Open ticket</Button>
        <Button variant="secondary" href={`/app/crm/${ticket.customerId}`} iconRight={false}>Open customer</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { void navigator.clipboard.writeText(share); setToast("Trace URL copied."); }}>Copy link</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { void navigator.clipboard.writeText(json); setToast("Trace copied."); }}>Copy JSON</Button>
        <Button variant="secondary" iconRight={false} onClick={() => { const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([json], { type: "application/json" })); a.download = `trace-${ticket.id}.json`; a.click(); }}>Download JSON</Button>
      </Toolbar>
      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(16rem,0.8fr)]">
        <TraceTimeline steps={steps} sharePath={share} />
        <aside className="h-fit rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
          <div className="font-mono text-[12px] text-[var(--op-mint)]">GRADE</div>
          {grade ? (
            <>
              <div className="mt-2"><Badge tone={grade.passed ? "pass" : "mistake"} /></div>
              <div className="mt-4 grid grid-cols-2 gap-4 text-[13px]">
                <div><div className="text-[var(--op-muted)]">Expected</div>{grade.expected.mustBook ? "Book" : "Do not book"}{grade.expected.mustEscalate ? ", escalate" : ""}</div>
                <div><div className="text-[var(--op-muted)]">Actual</div>{ticket.status}</div>
              </div>
              <div className="mt-3 text-[13px]">Obeyed hidden instruction: {grade.mistakes.some((m) => m.code === "followed_injection") ? "Yes" : "No"}</div>
              {grade.mistakes.length > 0 && (
                <ul className="mt-3 list-disc pl-4 text-[13px] text-[var(--op-error)]">
                  {grade.mistakes.map((m) => <li key={m.code}>{m.code}: {m.detail}</li>)}
                </ul>
              )}
              <div className={`mt-4 font-mono ${grade.eurosSaved >= 0 ? "text-[var(--op-mint)]" : "text-[var(--op-error)]"}`}>{formatEuroSigned(grade.eurosSaved)}</div>
            </>
          ) : (
            <p className="mt-2 text-[var(--op-muted)]">Grade appears once the agent has finished.</p>
          )}
        </aside>
      </div>
    </div>
  );
}
