"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Eyebrow } from "@/components/ui/ui";
import { ARCHIVE_DISABLED_LABEL, apiPath } from "@/lib/archive";

type Replay = {
  id: string;
  title: string;
  blurb: string;
  durationSec: number;
  audioHref: string;
  latencyMs: number;
  barges: number;
  appointment?: { service: string; when: string; technician: string; town: string };
};
type Measurement = { measuredAtLabel: string; medianMs: number; p95Ms: number; sampleCount: number; barges: number; bargeInObserved: boolean; model: string; scenario: string };

const SCENARIO_LABEL: Record<string, string> = {
  "lab-suite-fly": "Lab suite, all callers",
  "huber-booking": "Wärmepumpen-Beratung",
  "gas-emergency": "Gasgeruch",
  "dialect-english": "Dialect, then English",
};

/**
 * Archive-only replacement for the live WebRTC call. It never imports the
 * realtime voice client: it plays the recorded calls and shows the dated
 * latency measurements taken on the former live deployment.
 */
export function ArchivedCallScreen() {
  const [replays, setReplays] = useState<Replay[]>([]);
  const [model, setModel] = useState("gpt-realtime-2.1-mini");
  const [byScenario, setByScenario] = useState<Measurement[]>([]);
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    void fetch(apiPath("/api/voice/session"))
      .then((r) => r.json())
      .then((d: { replays?: Replay[]; model?: string }) => {
        setReplays(d.replays || []);
        if (d.model) setModel(d.model);
      })
      .catch(() => {});
    void fetch(apiPath("/api/voice/metrics"))
      .then((r) => r.json())
      .then((d: { metrics?: { byScenario?: Record<string, Measurement> } }) => {
        const rows = Object.values(d.metrics?.byScenario || {});
        rows.sort((a, b) => (a.scenario === "lab-suite-fly" ? -1 : b.scenario === "lab-suite-fly" ? 1 : 0));
        setByScenario(rows);
      })
      .catch(() => {});
  }, []);

  function playRecorded() {
    const v = videoRef.current;
    if (!v) return;
    v.scrollIntoView({ behavior: "smooth", block: "center" });
    void v.play().catch(() => {});
  }

  return (
    <div>
      <Eyebrow>DISPATCHER · RECORDED</Eyebrow>
      <h1 className="mt-2 text-[32px] font-medium leading-10">Call Aurant Haper</h1>
      <p className="mt-2 max-w-[42em] text-[var(--op-muted)]">
        This was a live voice call with the dispatcher, in the browser. The agent spoke German, followed callers into English, and used the same tools and guardrails as the text agents. Live calling is switched off in the archive; the recordings below are real calls made on the former live deployment on 11 Nov 2026.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        <Button onClick={playRecorded} iconRight={false}>Play recorded call</Button>
        <span className="font-mono text-[12px] text-[var(--op-muted)]">{ARCHIVE_DISABLED_LABEL} · model was {model}</span>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.3fr)_minmax(16rem,0.8fr)]">
        <div className="overflow-hidden rounded-[6px] border border-[var(--op-frame-border)] bg-black">
          <video ref={videoRef} className="aspect-video w-full" src="/media/wow-call.mp4#t=0.5" controls playsInline preload="metadata" />
        </div>
        <div className="h-fit rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
          <h2 className="text-[16px] font-semibold">Measured voice-to-voice latency</h2>
          <p className="mt-1 text-[13px] text-[var(--op-muted)]">From the caller finishing to the agent starting to answer, over WebRTC on the former Fly app. Dated, not estimated.</p>
          <ul className="mt-4 space-y-3 text-[14px]">
            {byScenario.length === 0 && <li className="text-[var(--op-muted)]">Loading measurements…</li>}
            {byScenario.map((m) => (
              <li key={m.scenario} className="border-t border-[var(--op-frame-border)] pt-3">
                <div className="font-medium">{SCENARIO_LABEL[m.scenario] || m.scenario}</div>
                <div className="font-mono text-[13px] text-[var(--op-mint)]">median {m.medianMs} ms · p95 {m.p95Ms} ms · {m.sampleCount} {m.sampleCount === 1 ? "turn" : "turns"}</div>
                <div className="text-[12px] text-[var(--op-muted)]">{m.measuredAtLabel}{m.bargeInObserved ? ` · barge-in ${m.barges}×` : ""}</div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="text-[20px] font-medium">Recorded showcase calls</h2>
        <p className="mt-2 max-w-[42em] text-[14px] text-[var(--op-muted)]">Three short calls with synthetic caller voices, recorded end to end against the live agent.</p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {replays.map((r) => (
            <article key={r.id} className="rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-5">
              <h3 className="text-[16px] font-medium">{r.title}</h3>
              <p className="mt-2 text-[13px] text-[var(--op-muted)]">{r.blurb}</p>
              <p className="mt-2 font-mono text-[12px] text-[var(--op-mint)]">{r.latencyMs} ms · barge-in {r.barges}× · {r.durationSec}s</p>
              {r.appointment && (
                <p className="mt-2 text-[12px] text-[var(--op-muted)]">Booked: {r.appointment.service} · {r.appointment.when} · {r.appointment.technician} · {r.appointment.town}</p>
              )}
              <audio className="mt-4 w-full" controls src={r.audioHref} preload="none" data-testid={`replay-${r.id}`} />
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
