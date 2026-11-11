"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Button, Badge, Eyebrow } from "@/components/ui/ui";
import { useSim } from "@/hooks/useSim";
import { CatchmentMap } from "@/components/app/CatchmentMap";
import { berlinHm } from "@/lib/format";
import type { VoiceLive } from "@/lib/types";

type Meta = {
  minutesLeft: number;
  model: string;
  maxSeconds: number;
  callers: { id: string; title: string; blurb: string; language: string }[];
  replays: { id: string; title: string; blurb: string; durationSec: number; audioHref: string; latencyMs: number; barges: number; appointment?: { service: string; when: string; technician: string; town: string } }[];
  measurement?: { measuredAtLabel: string; medianMs: number; p95Ms: number; sampleCount: number; barges: number; bargeInObserved: boolean; appointmentBooked: boolean; gasEmergencySafe: boolean; model: string; scenario: string } | null;
};

export function CallScreen() {
  const { state } = useSim();
  const voice = state?.voice as VoiceLive | undefined;
  const [meta, setMeta] = useState<Meta | null>(null);
  const [status, setStatus] = useState("Idle");
  const [error, setError] = useState<string | null>(null);
  const [replayId, setReplayId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [turnState, setTurnState] = useState<"listening" | "thinking" | "speaking" | null>(null);
  const hangupRef = useRef<null | (() => Promise<void>)>(null);

  useEffect(() => {
    fetch("/api/voice/session")
      .then((r) => r.json())
      .then((d) => setMeta(d))
      .catch(() => setError("Could not read the voice budget."));
    void import("@/lib/voice/client").then((m) => m.prewarmVoiceSession()).catch(() => {});
  }, []);

  async function begin(mode: "live" | "synthetic", callerId?: string) {
    setError(null);
    setNotice(null);
    setReplayId(null);
    setStatus("Connecting…");
    setTurnState("listening");
    const { startVoiceCall } = await import("@/lib/voice/client");
    try {
      const started = await startVoiceCall({
        mode,
        callerId,
        handlers: {
          onStatus: setStatus,
          onError: setError,
          onTurnState: setTurnState,
        },
      });
      if ("replay" in started && started.replay) {
        setNotice(started.reason);
        setStatus("Replay");
        setTurnState(null);
        setReplayId(meta?.replays[0]?.id || "huber-booking");
        return;
      }
      hangupRef.current = "hangup" in started ? started.hangup : null;
    } catch (e) {
      setError(e instanceof Error ? e.message : "The call could not start.");
      setStatus("Idle");
      setTurnState(null);
    }
  }

  async function hangup() {
    if (hangupRef.current) await hangupRef.current();
    hangupRef.current = null;
    setStatus("Ended");
    setTurnState(null);
  }

  const live = voice && (voice.status === "live" || voice.status === "replay" || voice.status === "connecting");
  const appt = (state?.appointments || []).find((a) => a.id === voice?.lastAppointmentId) || (voice?.lastAppointmentId ? state?.appointments.at(-1) : undefined);

  return (
    <div>
      <Eyebrow>DISPATCHER</Eyebrow>
      <h1 className="mt-2 text-[32px] font-medium leading-10">Call Aurant Haper</h1>
      <p className="mt-2 max-w-[42em] text-[var(--op-muted)]">
        A live voice call with the dispatcher, in the browser. The agent speaks German, follows you into English, and uses the same tools and guardrails as the text agents. The dashboard, the calendar and the catchment map should move while you talk.
      </p>

      <div className="mt-6 flex flex-wrap items-center gap-3 font-mono text-[13px] text-[var(--op-muted)]">
        <span>Model {meta?.model || "gpt-realtime-2.1-mini"}</span>
        <span>·</span>
        <span>{meta ? `${meta.minutesLeft} of 30 voice-minutes left today` : "Reading budget…"}</span>
        <span>·</span>
        <span>Cap 3 min/call, 2 calls/hour/network</span>
        {voice?.latencyMedianMs || voice?.latencyMs ? (
          <>
            <span>·</span>
            <span className="text-[var(--op-mint)]">
              This call {voice.latencyMedianMs || voice.latencyMs} ms median
              {voice.latencyP95Ms ? ` · p95 ${voice.latencyP95Ms} ms` : ""}
              {voice.latencySamples?.length ? ` · ${voice.latencySamples.length} turns` : ""}
            </span>
          </>
        ) : null}
        {voice && voice.barges > 0 ? (
          <>
            <span>·</span>
            <span>Barge-in {voice.barges}×</span>
          </>
        ) : null}
      </div>
      {meta?.measurement && (
        <p className="mt-3 max-w-[52em] text-[13px] text-[var(--op-muted)]">
          Last lab measurement, {meta.measurement.measuredAtLabel}: median {meta.measurement.medianMs} ms, p95 {meta.measurement.p95Ms} ms over {meta.measurement.sampleCount} turns
          {meta.measurement.bargeInObserved ? ", barge-in observed" : ""}.
          Model {meta.measurement.model}. These are live WebRTC voice-to-voice times on this Fly app, not estimates.
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <span onMouseEnter={() => { void import("@/lib/voice/client").then((m) => m.prewarmVoiceSession()).catch(() => {}); }}>
          <Button onClick={() => void begin("live")} disabled={!!hangupRef.current || status === "Connecting…"} iconRight={false}>
            Call Aurant Haper
          </Button>
        </span>
        {hangupRef.current && (
          <Button variant="secondary" onClick={() => void hangup()} iconRight={false}>
            Hang up
          </Button>
        )}
        <Button variant="ghost" onClick={() => void begin("synthetic", "huber-booking")} iconRight={false}>
          Play a demo caller
        </Button>
      </div>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-[13px] text-[var(--op-muted)]">
        <span>Status: {status}. {live ? `On the line ${voice?.seconds || 0}s / ${voice?.maxSeconds || 180}s.` : null}</span>
        {turnState && (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--op-frame-border)] px-2.5 py-0.5 font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--op-mint)]">
            <span className={`inline-block size-1.5 rounded-full ${turnState === "speaking" ? "bg-[var(--op-mint)]" : turnState === "thinking" ? "bg-[var(--op-warn)]" : "bg-[var(--op-muted)]"}`} />
            {turnState === "speaking" ? "Speaking" : turnState === "thinking" ? "Thinking" : "Listening"}
          </span>
        )}
      </p>
      {error && <p className="mt-2 text-[13px] text-[var(--op-error)]">{error}</p>}
      {notice && <p className="mt-2 text-[13px] text-[var(--op-warn)]">{notice} This is a recorded replay, not a live model call.</p>}

      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(16rem,0.9fr)]">
        <div className="rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
          <div className="flex items-baseline justify-between gap-3">
            <h2 className="text-[16px] font-semibold">Live transcript</h2>
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--op-mint)]">{voice?.status === "live" ? "Live" : voice?.status || "Idle"}</span>
          </div>
          <ol className="mt-4 space-y-3">
            {(!voice || voice.turns.length === 0) && <li className="text-[14px] text-[var(--op-muted)]">The transcript appears here, with tool calls inline, as soon as someone is speaking.</li>}
            {(voice?.turns || []).map((t) => (
              <li key={t.id} className="border-t border-[var(--op-frame-border)] pt-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[var(--op-mint)]">{t.role}</span>
                  {t.bargeIn && <Badge tone="warn">Barge-in</Badge>}
                  {t.tool && <Badge tone="live">{t.tool.name}</Badge>}
                </div>
                <p className="mt-1 whitespace-pre-wrap text-[15px] leading-6">{t.text}</p>
                {t.tool && (
                  <pre className="mt-2 overflow-x-auto font-mono text-[11px] text-[var(--op-muted)]">{JSON.stringify({ args: t.tool.args, result: t.tool.result }, null, 0)}</pre>
                )}
              </li>
            ))}
          </ol>
        </div>
        <div className="space-y-4">
          <CatchmentMap townId={voice?.townId} technicianName={voice?.technicianName || appt?.technicianName} booked={!!voice?.lastAppointmentId} />
          <div className="rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
            <h2 className="text-[16px] font-semibold">Calendar</h2>
            {appt ? (
              <p className="mt-3 text-[15px]">
                {appt.serviceName} · {appt.technicianName} · {berlinHm(appt.start)}
                <Link href={`/app/calendar/${appt.id}`} className="mt-2 block text-[13px] text-[var(--op-mint)]">Open the appointment →</Link>
              </p>
            ) : (
              <p className="mt-3 text-[14px] text-[var(--op-muted)]">A booked slot will appear here during the call.</p>
            )}
          </div>
        </div>
      </div>

      <section className="mt-12">
        <h2 className="text-[20px] font-medium">Recorded showcase calls</h2>
        <p className="mt-2 max-w-[42em] text-[14px] text-[var(--op-muted)]">
          Three short calls (synthetic voices) you can play when the live budget is spent, or to watch the same reactions without a microphone.
        </p>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {(meta?.replays || []).map((r) => (
            <article key={r.id} className="rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-5">
              <h3 className="text-[16px] font-medium">{r.title}</h3>
              <p className="mt-2 text-[13px] text-[var(--op-muted)]">{r.blurb}</p>
              <p className="mt-2 font-mono text-[12px] text-[var(--op-mint)]">{r.latencyMs} ms · barge-in {r.barges}× · {r.durationSec}s</p>
              <audio className="mt-4 w-full" controls src={r.audioHref} preload="none" />
              <Button variant="ghost" className="mt-2" iconRight={false} onClick={() => { setReplayId(r.id); setNotice("Playing a recorded showcase call. It is not a live model session."); }}>
                Watch it on the map
              </Button>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
