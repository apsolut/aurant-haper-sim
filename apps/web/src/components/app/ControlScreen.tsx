"use client";

import { ARCHIVE, ARCHIVE_DISABLED_LABEL, apiPath } from "@/lib/archive";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Badge, Button, Eyebrow } from "@/components/ui/ui";

type Control = {
  segments: Array<{ id: string; name: string; channel: string; model: string; provider: string; profile: string; fallbackModel: string; judge: string; harness: string; guardrails: string[] }>;
  series: Array<{ t: string; segment: string; score: number }>;
  slos: Array<{ id: string; name: string; target: string; current: string; ok: boolean }>;
  incident: { id: string; kind: string; status: string; ttrSeconds?: number; timeline: { at: string; text: string }[] } | null;
  lastGreenVersion: string;
  activeVersion: string;
  scale: { desired: number; running: number; coldStartMs?: number; queueDepth: number; throughput: number; p95Ms: number; live: boolean; note: string; measuredAtLabel?: string; firstJobMs?: number; jobsCompleted?: number; estimatedCents?: number; events: { at: string; action: string; text: string; live: boolean; ms?: number }[] };
};

export function ControlScreen() {
  const [state, setState] = useState<Control | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = () => fetch(apiPath("/api/control")).then((r) => r.json()).then(setState).catch(() => setError("Could not load the control plane."));
  useEffect(() => { void load(); }, []);

  async function post(path: string, body: unknown, label: string) {
    setBusy(label);
    setError(null);
    try {
      const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const json = await res.json();
      setState(json);
    } catch {
      setError("The action failed.");
    } finally {
      setBusy(null);
    }
  }

  async function breakSomething(kind: "bad-prompt" | "slow-model" | "provider-outage") {
    if (ARCHIVE) {
      // Archived replay: the same incident timeline the live process wrote, re-enacted in the browser.
      const labels = {
        "bad-prompt": "A bad prompt version was injected on lead-booking.",
        "slow-model": "A slow model was pinned on support-faq (artificial 3s delay).",
        "provider-outage": "The primary provider was marked down.",
      } as const;
      const started = new Date();
      const at = started.toISOString();
      setState((prev) => prev && ({
        ...prev,
        activeVersion: kind === "bad-prompt" ? "v3.bad" : prev.lastGreenVersion,
        incident: { id: `replay-${kind}`, kind, status: "open", timeline: [
          { at, text: "SLO burn: " + labels[kind] },
          { at, text: "Alert fired. Judge score on the affected segment dropped below 0.90." },
        ] },
      }));
      window.setTimeout(() => {
        const rec = new Date().toISOString();
        const ttr = Math.max(1, Math.round((Date.now() - started.getTime()) / 1000));
        setState((prev) => prev && prev.incident ? ({
          ...prev,
          activeVersion: prev.lastGreenVersion,
          incident: { ...prev.incident, status: "recovered", ttrSeconds: ttr, timeline: [
            ...prev.incident.timeline,
            { at: rec, text: kind === "bad-prompt" ? "Automatic rollback to last green version (v2.gated)." : "Automatic failover to the segment fallback model." },
            { at: rec, text: `Time to recover: ${ttr} s. (Archived replay of the recorded remediation flow.)` },
          ] },
        }) : prev);
      }, 4500);
      return;
    }
    await post("/api/control", { action: "break", kind }, "break");
    window.setTimeout(() => { void post("/api/control", { action: "recover" }, "recover"); }, 4500);
  }

  return (
    <div>
      <Eyebrow>AGENT CONTROL PLANE</Eyebrow>
      <h1 className="mt-2 text-[32px] font-medium leading-10">The platform behind the agents</h1>
      <p className="mt-2 max-w-[46em] text-[var(--op-muted)]">
        One agent definition, a model and a judge per segment, elastic workers, SLOs with automatic rollback, and a trace across channels. Fly Machines scaling is live when a token is present. Kubernetes is a reference design for an enterprise port — it is not running in this demo.
      </p>
      {error && <p className="mt-3 text-[13px] text-[var(--op-error)]">{error}</p>}

      <h2 className="mt-10 text-[20px] font-medium">Multi-model router</h2>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-[13px]">
          <thead className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--op-muted)]">
            <tr>{["Segment", "Profile", "Model", "Fallback", "Judge rubric", "Harness"].map((h) => <th key={h} className="pb-2 pr-3">{h}</th>)}</tr>
          </thead>
          <tbody>
            {(state?.segments || []).map((s) => (
              <tr key={s.id} className="border-t border-[var(--op-frame-border)] align-top">
                <td className="py-3 pr-3 font-medium">{s.name}<div className="text-[12px] text-[var(--op-muted)]">{s.channel}</div></td>
                <td className="py-3 pr-3">{s.profile}</td>
                <td className="py-3 pr-3 font-mono">{s.model}</td>
                <td className="py-3 pr-3 font-mono">{s.fallbackModel}</td>
                <td className="py-3 pr-3">{s.judge}</td>
                <td className="py-3 pr-3">{s.harness}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-[13px] text-[var(--op-muted)]">Judge scores over the last simulated week (synthetic series, labelled as such): {["emergency-voice", "lead-booking", "support-faq", "back-office-legal", "gdpr"].map((id) => {
        const pts = (state?.series || []).filter((p) => p.segment === id);
        const last = pts.at(-1);
        return `${id} ${last ? last.score : "—"}`;
      }).join(" · ")}</p>

      <h2 className="mt-10 text-[20px] font-medium">Elastic scale (Fly, live when configured)</h2>
      <p className="mt-2 max-w-[46em] text-[14px] text-[var(--op-muted)]">{state?.scale.note}</p>
      <div className="mt-4 flex flex-wrap gap-2">
        {ARCHIVE ? (
          <Button disabled iconRight={false} title="The measured spike below was recorded on the former Fly deployment.">{ARCHIVE_DISABLED_LABEL}</Button>
        ) : (
          <>
            <Button iconRight={false} loading={busy === "spike"} onClick={() => void post("/api/control/scale", { action: "spike" }, "spike")}>Spike 3 workers</Button>
            <Button variant="secondary" iconRight={false} loading={busy === "down"} onClick={() => void post("/api/control/scale", { action: "down" }, "down")}>Scale back to 1</Button>
          </>
        )}
        <Link href="/docs-architecture" className="hidden" />
        <a href="/how-it-works#architecture" className="inline-flex min-h-11 items-center text-[13px] text-[var(--op-mint)]">Kubernetes reference →</a>
      </div>
      {state?.scale.measuredAtLabel && (
        <p className="mt-3 text-[13px] text-[var(--op-muted)]">
          Last live measurement, {state.scale.measuredAtLabel}
          {state.scale.jobsCompleted != null ? ` · ${state.scale.jobsCompleted} jobs completed` : ""}
          {state.scale.firstJobMs != null ? ` · first job ${ (state.scale.firstJobMs / 1000).toFixed(1) } s after enqueue` : ""}
          {state.scale.estimatedCents != null ? ` · estimated extra-machine cost ~${state.scale.estimatedCents}¢` : ""}.
          Numbers come from a real Fly Machines spike, not a simulation.
        </p>
      )}
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        {[
          ["Cold start", state?.scale.coldStartMs ? `${(state.scale.coldStartMs / 1000).toFixed(1)} s` : "—"],
          ["Max queue", String(state?.scale.queueDepth ?? "—")],
          ["Throughput", state?.scale.throughput ? `${state.scale.throughput}/s` : "—"],
          ["p95", state?.scale.p95Ms ? `${state.scale.p95Ms} ms` : "—"],
        ].map(([k, v]) => (
          <div key={k} className="rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-4">
            <div className="font-mono text-[11px] uppercase text-[var(--op-muted)]">{k}</div>
            <div className="mt-1 text-[22px] tabular-nums">{v}</div>
          </div>
        ))}
      </div>
      <ul className="mt-3 space-y-1 font-mono text-[12px] text-[var(--op-muted)]">
        {(state?.scale.events || []).map((e, i) => <li key={i}>{e.live ? "LIVE" : "REF"} · {e.text}{e.ms != null ? ` (${e.ms} ms)` : ""}</li>)}
      </ul>

      <h2 className="mt-10 text-[20px] font-medium">SLOs and auto-remediation</h2>
      <ul className="mt-4 space-y-2">
        {(state?.slos || []).map((s) => (
          <li key={s.id} className="flex flex-wrap items-baseline justify-between gap-3 rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] px-4 py-3">
            <span><Badge tone={s.ok ? "pass" : "mistake"} /> {s.name} · target {s.target}</span>
            <span className="font-mono text-[13px] text-[var(--op-muted)]">{s.current}</span>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex flex-wrap gap-2">
        <Button variant="secondary" iconRight={false} onClick={() => void breakSomething("bad-prompt")}>{ARCHIVE ? "Replay: bad prompt" : "Break: bad prompt"}</Button>
        <Button variant="secondary" iconRight={false} onClick={() => void breakSomething("slow-model")}>{ARCHIVE ? "Replay: slow model" : "Break: slow model"}</Button>
        <Button variant="secondary" iconRight={false} onClick={() => void breakSomething("provider-outage")}>{ARCHIVE ? "Replay: provider outage" : "Break: provider outage"}</Button>
      </div>
      <p className="mt-2 text-[13px] text-[var(--op-muted)]">Active version: {state?.activeVersion}. Last green: {state?.lastGreenVersion}. {ARCHIVE ? `${ARCHIVE_DISABLED_LABEL}: the buttons replay the recorded alert-and-rollback timeline in your browser; no fault is injected.` : "The injected fault is real inside this process (prompt flag / delayed fallback / marked outage). Recovery is automatic after a few seconds."}</p>
      {state?.incident && (
        <ol className="mt-4 space-y-2 rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-5 text-[14px]">
          {state.incident.timeline.map((t, i) => <li key={i}><span className="font-mono text-[12px] text-[var(--op-mint)]">{t.at.slice(11, 19)}</span> {t.text}</li>)}
          {state.incident.ttrSeconds != null && <li className="text-[var(--op-mint)]">Time to recover: {state.incident.ttrSeconds} s.</li>}
        </ol>
      )}

      <h2 className="mt-10 text-[20px] font-medium">Cross-platform deploy</h2>
      <p className="mt-2 max-w-[46em] text-[14px] text-[var(--op-muted)]">
        The same lead-qualifier definition is served on web chat, the in-browser voice call, email, and a WhatsApp-style simulated channel. <Link href="/app/journey" className="text-[var(--op-mint)]">See one customer across all four, with an OpenTelemetry-style trace →</Link>
      </p>
    </div>
  );
}
