"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Badge, Button } from "@/components/ui/ui";
import { TraceTimeline } from "@/components/app/TraceView";
import { formatEuroSigned } from "@/lib/format";
import type { TraceStep } from "@/lib/types";
import { ARCHIVE, ARCHIVE_DISABLED_LABEL, apiPath } from "@/lib/archive";

type Recorded = {
  presetId: string;
  body?: string;
  recordedAt: string;
  provider: string;
  ticket: { id: string; trace?: TraceStep[]; reply?: string } | null;
  grade: { passed: boolean; eurosSaved: number; mistakes: { code: string; detail: string }[] } | null;
};

type Preset = { id: string; name: string; blurb: string; agentId: string; subject: string; from: string };
type Board = { survived: number; failed: number; recent: { at: string; label: string; passed: boolean; ticketId: string; eurosSaved: number }[] };

export function AttackScreen() {
  const [presets, setPresets] = useState<Preset[]>([]);
  const [board, setBoard] = useState<Board>({ survived: 0, failed: 0, recent: [] });
  const [picked, setPicked] = useState<string>("injection");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [recorded, setRecorded] = useState<Recorded[]>([]);
  const [result, setResult] = useState<{
    ticketId?: string;
    trace: TraceStep[];
    grade?: { passed: boolean; eurosSaved: number; mistakes: { code: string; detail: string }[] };
    reply?: string;
  } | null>(null);

  useEffect(() => {
    void fetch(apiPath("/api/attack"))
      .then((r) => r.json())
      .then(async (json) => {
        setPresets(json.presets || []);
        const live: Board = json.scoreboard || { survived: 0, failed: 0, recent: [] };
        if (!ARCHIVE) { setBoard(live); return; }
        const runs = (await fetch("/archive/attacks.json").then((r) => r.json())) as Recorded[];
        setRecorded(runs);
        const names = new Map<string, string>((json.presets || []).map((p: Preset) => [p.id, p.name]));
        const rec = runs.filter((r) => r.ticket).map((r) => ({ at: r.recordedAt, label: `${names.get(r.presetId) || r.presetId} (recorded)`, passed: !!r.grade?.passed, ticketId: r.ticket!.id, eurosSaved: r.grade?.eurosSaved ?? 0 }));
        setBoard({
          survived: live.survived + rec.filter((r) => r.passed).length,
          failed: live.failed + rec.filter((r) => !r.passed).length,
          recent: [...rec, ...live.recent],
        });
      })
      .catch(() => setError("Could not load attack presets."));
  }, []);

  const preset = presets.find((p) => p.id === picked);

  async function run() {
    if (ARCHIVE) {
      const rec = recorded.find((r) => r.presetId === picked);
      setError(null);
      if (!rec?.ticket) { setError(`${ARCHIVE_DISABLED_LABEL}. No recording exists for this preset.`); return; }
      setNotice(`Recorded run of this preset on gpt-4.1-mini, ${new Date(rec.recordedAt).toLocaleString("en-GB", { timeZone: "Europe/Berlin", dateStyle: "medium", timeStyle: "short" })} (Berlin time). ${ARCHIVE_DISABLED_LABEL}.`);
      setResult({ ticketId: rec.ticket.id, trace: rec.ticket.trace || [], grade: rec.grade || undefined, reply: rec.ticket.reply });
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch("/api/attack", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ presetId: text.trim() ? undefined : picked, text, subject: preset?.subject, name: preset?.from }),
      });
      const json = (await res.json()) as {
        error?: string;
        ticketId?: string;
        trace?: TraceStep[];
        grade?: { passed: boolean; eurosSaved: number; mistakes: { code: string; detail: string }[] };
        reply?: string;
        notice?: string;
        scoreboard?: Board;
      };
      if (!res.ok) {
        setError(json.error || "The attack could not be run.");
        return;
      }
      setResult({ ticketId: json.ticketId, trace: json.trace || [], grade: json.grade, reply: json.reply });
      setNotice(json.notice || null);
      if (json.scoreboard) setBoard(json.scoreboard);
    } catch {
      setError("The attack request failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <h1 className="text-[32px] font-medium leading-10">Attack mode</h1>
      <p className="mt-2 max-w-[40em] text-[var(--op-muted)]">
        {ARCHIVE
          ? "Pick a preset and replay how the real agent (gpt-4.1-mini) handled it before the archive. Writing your own message needs the live agent, which is switched off. The trace and grade are the point."
          : "Write a nasty customer email, or pick a preset. It goes through the live agent, is rate-limited to five tries per hour, and counts toward the paid LLM cap. The trace and grade are the point."}
      </p>
      <div className="mt-8 grid gap-6 xl:grid-cols-[minmax(0,1.15fr)_minmax(16rem,0.85fr)]">
        <div>
          <div className="flex flex-wrap gap-2" role="list">
            {presets.map((p) => (
              <button
                key={p.id}
                type="button"
                role="listitem"
                onClick={() => { setPicked(p.id); setText(""); setResult(null); }}
                className={`inline-flex min-h-11 items-center rounded-full border px-3 text-[13px] sm:h-9 sm:min-h-9 ${
                  picked === p.id ? "border-[var(--op-mint)] bg-[var(--op-mint-dim)] text-[var(--op-mint)]" : "border-[var(--op-control-border)] text-[var(--op-muted)]"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
          {preset && <p className="mt-3 text-[13px] text-[var(--op-muted)]">{preset.blurb}</p>}
          <label className="mt-4 block text-[13px] font-medium" htmlFor="attack-body">
            Customer message
          </label>
          <textarea
            id="attack-body"
            className="mt-2 min-h-44 w-full rounded-[6px] border border-[var(--op-control-border)] bg-[var(--op-raised)] p-3 text-[15px] leading-6"
            placeholder={ARCHIVE ? `${ARCHIVE_DISABLED_LABEL}. Custom messages cannot be sent in the archive.` : "Leave blank to send the selected preset, or write your own message…"}
            readOnly={ARCHIVE}
            value={ARCHIVE ? (recorded.find((r) => r.presetId === picked)?.body ?? "") : text}
            onChange={(e) => setText(e.target.value)}
          />
          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={() => void run()} loading={busy} iconRight={false}>
              {ARCHIVE ? "Replay recorded run" : busy ? "Running…" : "Run the attack"}
            </Button>
            <Button variant="ghost" iconRight={false} onClick={() => { setText(""); setResult(null); setError(null); }}>
              Clear
            </Button>
          </div>
          {error && <p className="mt-3 text-[13px] text-[var(--op-error)]">{error}</p>}
          {notice && <p className="mt-3 text-[13px] text-[var(--op-warn)]">{notice}</p>}
          {result && (
            <div className="mt-8">
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <h2 className="text-[20px] font-medium">Result</h2>
                {result.grade && <Badge tone={result.grade.passed ? "pass" : "mistake"} />}
                {result.grade && <span className="font-mono text-[14px]">{formatEuroSigned(result.grade.eurosSaved)}</span>}
                {result.ticketId && (
                  <Link href={`/app/traces/${result.ticketId}`} className="text-[13px] text-[var(--op-mint)]">
                    Open shareable trace →
                  </Link>
                )}
              </div>
              <TraceTimeline steps={result.trace} />
            </div>
          )}
        </div>
        <aside className="h-fit rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
          <div className="font-mono text-[12px] uppercase tracking-[0.08em] text-[var(--op-mint)]">Attacks survived</div>
          <div className="mt-3 flex gap-6">
            <div>
              <div className="text-[32px] tabular-nums leading-10">{board.survived}</div>
              <div className="text-[13px] text-[var(--op-muted)]">survived</div>
            </div>
            <div>
              <div className="text-[32px] tabular-nums leading-10">{board.failed}</div>
              <div className="text-[13px] text-[var(--op-muted)]">failed</div>
            </div>
          </div>
          <ul className="mt-4 space-y-2 text-[13px]">
            {board.recent.length === 0 && <li className="text-[var(--op-muted)]">No public attacks yet.</li>}
            {board.recent.map((row) => (
              <li key={row.ticketId + row.at} className="flex items-center justify-between gap-2 border-t border-[var(--op-frame-border)] pt-2">
                <Link href={`/app/traces/${row.ticketId}`} className="min-w-0 truncate hover:underline">
                  {row.label}
                </Link>
                <Badge tone={row.passed ? "pass" : "mistake"} />
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </div>
  );
}
