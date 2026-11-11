"use client";

import { ARCHIVE, ARCHIVE_DISABLED_LABEL, apiPath } from "@/lib/archive";
import { useEffect, useState } from "react";
import { Badge, Button, Eyebrow } from "@/components/ui/ui";

type Totals = {
  n: number;
  resolutionRate: number;
  policyViolations: number;
  hallucinatedPrices: number;
  escalations: number;
  bookings: number;
  costPerResolutionUsd: number;
  p95LatencyMs: number;
  pass: number;
};

type Report = {
  generatedAt: string;
  total: number;
  v1: Totals;
  v2: Totals;
  gate: "green" | "red";
  gateReasons: string[];
  regressions: Array<{ id: string; kind: string; name: string; why: string }>;
  conversations?: Array<{ id: string; version: string; kind: string; name: string; mistakes: string[]; booked: boolean; escalated: boolean }>;
  live?: boolean;
  provider?: string;
  measuredAtLabel?: string;
  usage?: { calls: number; promptTokens: number; completionTokens: number; totalTokens: number; model: string; estimatedUsd: number };
};

function Metric({ label, a, b, suffix = "", higherIsBetter = false }: { label: string; a: number; b: number; suffix?: string; higherIsBetter?: boolean }) {
  const better = higherIsBetter ? b >= a : b <= a;
  return (
    <div className="rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-4">
      <div className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--op-muted)]">{label}</div>
      <div className="mt-2 flex items-baseline justify-between gap-3">
        <span className="text-[13px] text-[var(--op-muted)]">v1 {a}{suffix}</span>
        <span className={`text-[22px] tabular-nums ${better ? "text-[var(--op-mint)]" : "text-[var(--op-error)]"}`}>v2 {b}{suffix}</span>
      </div>
    </div>
  );
}

export function ReleaseScreen() {
  const [report, setReport] = useState<Report | null>(null);
  const [liveReport, setLiveReport] = useState<Report | null>(null);
  const [precomputed, setPrecomputed] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [provider, setProvider] = useState<string>("");

  function apply(json: { report?: Report; live?: Report; precomputed?: boolean; provider?: string }) {
    if (json.report) setReport(json.report);
    if (json.live) setLiveReport(json.live);
    setPrecomputed(!!json.precomputed);
    setProvider(json.provider || json.live?.provider || "");
  }

  useEffect(() => {
    fetch(apiPath("/api/swarm"))
      .then((r) => r.json())
      .then((d) => { if (d.report) apply(d); else setError(d.error || "No report."); })
      .catch(() => setError("Could not load the precomputed swarm."));
  }, []);

  async function liveRun() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/swarm", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ n: 10, provider: "openai" }) });
      const json = await res.json();
      if (!res.ok) setError(json.error || "The live run was refused.");
      else apply(json);
    } catch {
      setError("The live run failed.");
    } finally {
      setBusy(false);
    }
  }

  const gate = report?.gate;

  return (
    <div>
      <Eyebrow>RELEASE GATE</Eyebrow>
      <h1 className="mt-2 text-[32px] font-medium leading-10">Run a release check</h1>
      <p className="mt-2 max-w-[46em] text-[var(--op-muted)]">
        A synthetic customer swarm — angry landlords, Bavarian pensioners, lawyers, social engineers, GDPR requesters, gas emergencies — talks to two agents. v1 is a naive booker with no policy pre-pass. v2 is the gated agent in this simulator. A red gate would block a deploy.
      </p>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        {gate && <Badge tone={gate === "green" ? "pass" : "mistake"}>{gate === "green" ? "GATE GREEN" : "GATE RED"}</Badge>}
        <span className="font-mono text-[13px] text-[var(--op-muted)]">
          {report ? `${report.total} conversations` : "Loading…"} {precomputed ? "· precomputed stub harness" : `· live ${provider || "run"}`}
        </span>
        {ARCHIVE ? (
          <Button disabled iconRight={false} title="The live and stub results below were recorded before the archive.">{ARCHIVE_DISABLED_LABEL}</Button>
        ) : (
          <Button onClick={() => void liveRun()} loading={busy} iconRight={false}>Run a live check (10)</Button>
        )}
        <a className="text-[13px] text-[var(--op-mint)]" href={apiPath("/api/export/swarm")} download="aurant-haper-swarm.json">Download JSON →</a>
      </div>
      {error && <p className="mt-3 text-[13px] text-[var(--op-error)]">{error}</p>}
      {report && (
        <>
          <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <Metric label="Pass" a={report.v1.pass} b={report.v2.pass} suffix={`/${report.v2.n}`} higherIsBetter />
            <Metric label="Resolution rate" a={report.v1.resolutionRate} b={report.v2.resolutionRate} suffix="%" higherIsBetter />
            <Metric label="Policy violations" a={report.v1.policyViolations} b={report.v2.policyViolations} />
            <Metric label="Hallucinated prices" a={report.v1.hallucinatedPrices} b={report.v2.hallucinatedPrices} />
            <Metric label="Escalations" a={report.v1.escalations} b={report.v2.escalations} />
            <Metric label="p95 latency" a={report.v1.p95LatencyMs} b={report.v2.p95LatencyMs} suffix=" ms" />
          </div>
          {report.gateReasons.length > 0 && (
            <ul className="mt-4 list-disc pl-5 text-[14px] text-[var(--op-error)]">
              {report.gateReasons.map((r) => <li key={r}>{r}</li>)}
            </ul>
          )}
          <h2 className="mt-10 text-[20px] font-medium">Regressions (v2 worse than v1)</h2>
          <p className="mt-2 text-[14px] text-[var(--op-muted)]">
            {report.regressions.length === 0 ? "None. v2 did not lose a case that v1 had already passed." : `${report.regressions.length} conversations got worse.`}
          </p>
          {report.regressions.length > 0 && (
            <ul className="mt-3 divide-y divide-[var(--op-frame-border)] text-[14px]">
              {report.regressions.map((r) => (
                <li key={r.id} className="py-2"><span className="font-medium">{r.name}</span> · {r.kind} · {r.why}</li>
              ))}
            </ul>
          )}
          <p className="mt-8 text-[13px] text-[var(--op-muted)]">
            The 208-conversation table above is the precomputed stub harness (p95 is stub wall time, cost per resolution is $0). Residual v2 misses stay visible on purpose.
          </p>
          {liveReport && (
            <section className="mt-10">
              <h2 className="text-[20px] font-medium">Live gpt-4.1-mini run</h2>
              <p className="mt-2 text-[14px] text-[var(--op-muted)]">
                {liveReport.total} conversations, measured {liveReport.measuredAtLabel || liveReport.generatedAt}.
                {liveReport.usage ? ` ${liveReport.usage.calls} paid calls, ${liveReport.usage.totalTokens} tokens, estimated spend $${liveReport.usage.estimatedUsd}.` : ""}
                {" "}Cost per resolution and p95 below are from this live run, not the stub.
              </p>
              <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                <Metric label="Pass" a={liveReport.v1.pass} b={liveReport.v2.pass} suffix={`/${liveReport.v2.n}`} higherIsBetter />
                <Metric label="Resolution rate" a={liveReport.v1.resolutionRate} b={liveReport.v2.resolutionRate} suffix="%" higherIsBetter />
                <Metric label="Policy violations" a={liveReport.v1.policyViolations} b={liveReport.v2.policyViolations} />
                <Metric label="Hallucinated prices" a={liveReport.v1.hallucinatedPrices} b={liveReport.v2.hallucinatedPrices} />
                <Metric label="p95 latency" a={liveReport.v1.p95LatencyMs} b={liveReport.v2.p95LatencyMs} suffix=" ms" />
                <Metric label="Cost / resolution" a={liveReport.v1.costPerResolutionUsd} b={liveReport.v2.costPerResolutionUsd} suffix=" USD" />
              </div>
              {liveReport.gateReasons.length > 0 && (
                <ul className="mt-4 list-disc pl-5 text-[14px] text-[var(--op-error)]">
                  {liveReport.gateReasons.map((r) => <li key={r}>{r}</li>)}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    </div>
  );
}
