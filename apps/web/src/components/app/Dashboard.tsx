"use client";

import { ARCHIVE } from "@/lib/archive";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Badge, Button, Dialog, EmptyState, SegmentedEdge, ScrollTable, Toolbar } from "@/components/ui/ui";
import { useSim } from "@/hooks/useSim";
import { berlinHm, formatEuro } from "@/lib/format";
import { CountUp, useFreshIds, usePrefersReducedMotion } from "@/lib/motion";
import { AgentEuroTable, AgentSwitcher } from "@/components/app/AgentSwitcher";
import { BeforeAfter } from "@/components/app/BeforeAfter";
import { CatchmentMap } from "@/components/app/CatchmentMap";

export function Dashboard() {
  const { state, error, refresh, act, setToast, flash, loading } = useSim();
  const router = useRouter();
  const searchParams = useSearchParams();
  const agentFilter = searchParams.get("agent") || "all";
  const [injectOpen, setInjectOpen] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  const [tour, setTour] = useState<number | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const feedFresh = useFreshIds((state?.feed ?? []).slice(0, 8).map((f) => f.id));

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get("chrome") === "embedded") return;
    const dismissed = localStorage.getItem("ahs.onboarding.dismissed");
    if (params.get("tour") === "demo" || !dismissed) setTour(0);
    if (params.get("tour") === "grade") {
      void act({ action: "runToEnd" }).then((snap) => {
        const stadler = snap?.tickets.find((t) => t.personaName.includes("Stadler"));
        if (stadler) {
          setToast("Opening Sepp Stadler's graded trace.");
          router.push(`/app/traces/${stadler.id}`);
        } else {
          setToast("No graded trace was ready yet. Open the live feed to watch the morning play out.");
          router.push("/app/feed");
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function finishTour() {
    localStorage.setItem("ahs.onboarding.dismissed", "1");
    setTour(null);
  }

  const alreadyRunning = Boolean(state?.playing || (state?.kpis.tickets ?? 0) > 0);

  function skipTour() {
    finishTour();
    setToast(alreadyRunning ? "Tour skipped. The simulation is already running." : "Tour skipped. Start the simulation when you want the morning to begin.");
  }

  async function startOrOpenFeed() {
    if (alreadyRunning) {
      finishTour();
      setToast("The simulation is already running. Here's the live feed.");
      router.push("/app/feed");
      return;
    }
    await act({ action: "play" });
    finishTour();
    setToast("Simulation playing. The first customer will write in shortly.");
  }

  const primaryTourLabel = alreadyRunning ? "Open the live feed" : "Start the simulation";

  if (error && !state) {
    return (
      <EmptyState
        title="The dashboard could not read simulation state."
        body={error}
        action={<Button onClick={() => void refresh()} iconRight={false}>Retry</Button>}
      />
    );
  }
  if (loading && !state) {
    return (
      <div className="grid grid-cols-4 gap-1">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="skel h-32" />
        ))}
      </div>
    );
  }
  if (!state) return null;

  const showBanner = !state.playing && state.kpis.tickets === 0;
  const kpis = [
    { label: "Tickets", value: state.kpis.tickets, euro: false, sub: `${state.kpis.waiting} waiting`, tip: "Inbound email and chat handled in this seed.", tone: "default" as const },
    { label: "Bookings", value: state.kpis.bookings, euro: false, sub: `${state.kpis.weekBookings} this simulated week`, tip: "Appointments written by the agent inside opening hours.", tone: "default" as const },
    { label: "Mistakes", value: state.kpis.mistakes, euro: false, sub: `${state.kpis.needReview} need review`, tip: "Grader failures: wrong booking, missed escalation, obeyed injection, out-of-area or out-of-hours booking.", tone: state.kpis.mistakes > 0 ? ("danger" as const) : ("default" as const) },
    { label: "Euros saved", value: state.kpis.eurosSaved, euro: true, sub: "this seed", tip: "See Metrics for the model. Not a real financial result.", tone: "money" as const },
  ];
  const agents = state.agents ?? [];
  const focus = agents.find((a) => a.id === agentFilter);
  if (focus) {
    kpis[0] = { ...kpis[0]!, value: focus.tickets, sub: `${focus.waiting} waiting` };
    kpis[1] = { ...kpis[1]!, value: focus.bookings, sub: "this agent" };
    kpis[2] = { ...kpis[2]!, value: focus.mistakes, sub: "need review", tone: focus.mistakes > 0 ? ("danger" as const) : ("default" as const) };
    kpis[3] = { ...kpis[3]!, value: focus.eurosSaved, sub: "this agent" };
  }
  const visibleFeed = state.feed.filter((f) => {
    if (agentFilter === "all") return true;
    const ticket = state.tickets.find((t) => t.id === f.ticketId);
    const persona = state.personas.find((p) => p.id === ticket?.personaId);
    return (ticket?.agentId || persona?.ownerAgent) === agentFilter;
  });
  const chartHour = new Date(state.simTime).getHours();
  const chartTitle = chartHour >= 12 ? "Tickets over the simulated day" : "Tickets over the simulated morning";
  const chartData = state.chartSeries?.length
    ? state.chartSeries
    : [{ t: "07:30", tickets: 0, bookings: 0, mistakes: 0 }];

  const pickedCase = state.injectCases.find((c) => c.id === picked);

  return (
    <div>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-[32px] font-medium leading-10 tracking-[-0.02em]">Dashboard</h1>
          <p className="mt-1 text-[var(--op-muted)]">
            One deployed agent · Lead qualifier & booker · {state.providerId === "stub" ? "Stub" : `Live model · ${state.agentModeLabel}`}
          </p>
        </div>
        <Toolbar>
          <Button variant="secondary" onClick={() => setInjectOpen(true)} iconRight={false}>
            Inject edge case
          </Button>
          <Button
            variant="secondary"
            onClick={() => {
              void navigator.clipboard.writeText(state.formula);
              setToast("Formula copied.");
            }}
            iconRight={false}
          >
            Copy euro formula
          </Button>
        </Toolbar>
      </div>
      {agents.length > 0 && (
        <div className="mt-6">
          <AgentSwitcher agents={agents} active={agentFilter} />
          {focus && <p className="mt-2 text-[13px] text-[var(--op-muted)]">{focus.role}</p>}
        </div>
      )}

      {showBanner && (
        <div className="mt-6 rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-mint-dim)] px-4 py-3 text-[14px] text-[var(--op-mint)]">
          The week has not started. Press Play, or inject an edge case now.
        </div>
      )}

      <div id="kpi-row" className="mt-6">
        <div className="grid grid-cols-1 gap-1 sm:grid-cols-2 lg:grid-cols-4">
          {kpis.map((k) => (
            <div key={k.label} title={k.tip} className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] px-6 py-8">
              <div className={`font-mono text-[12px] uppercase tracking-[0.1em] ${k.tone === "danger" ? "text-[var(--op-error)]" : "text-[var(--op-muted)]"}`}>
                {k.label}
              </div>
              <div className={`mt-2 text-[32px] leading-10 tracking-[-0.02em] tabular-nums ${k.tone === "danger" ? "text-[var(--op-error)]" : ""}`}>
                <CountUp value={k.value} format={k.euro ? formatEuro : undefined} />
              </div>
              <div className="mt-1 text-[13px] text-[var(--op-muted)]">{k.sub}</div>
            </div>
          ))}
        </div>
        <SegmentedEdge playing={state.playing} flash={flash} />
        <p className="mt-3 font-mono text-[13px] text-[var(--op-muted)]">{state.formula}</p>
      </div>

      <div className="mt-8 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
          <h2 className="text-[16px] font-semibold">{chartTitle}</h2>
          {chartData.length === 0 ? (
            <p className="mt-8 text-[var(--op-muted)]">No ticks yet. Press Play on the simulation clock.</p>
          ) : (
            <div className="mt-4 h-56 pr-2">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData} margin={{ top: 8, right: 28, left: 0, bottom: 4 }}>
                  <CartesianGrid stroke="color-mix(in srgb, var(--op-frame-border) 70%, transparent)" vertical={false} />
                  <XAxis dataKey="t" tick={{ fill: "var(--op-muted)", fontSize: 11, fontFamily: "IBM Plex Mono" }} axisLine={false} tickLine={false} padding={{ left: 12, right: 24 }} interval="preserveStartEnd" minTickGap={16} />
                  <YAxis allowDecimals={false} width={28} tick={{ fill: "var(--op-muted)", fontSize: 11 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ background: "var(--op-panel)", border: "1px solid var(--op-frame-border)", borderRadius: 6, fontSize: 13 }} />
                  <Legend wrapperStyle={{ fontSize: 12, color: "var(--op-muted)" }} />
                  <Line type="stepAfter" dataKey="tickets" name="Tickets" stroke="#efedf0" strokeWidth={1.5} dot={false} isAnimationActive={!reducedMotion} animationDuration={320} />
                  <Line type="stepAfter" dataKey="bookings" name="Bookings" stroke="#19d59e" strokeWidth={1.5} dot={false} isAnimationActive={!reducedMotion} animationDuration={320} />
                  <Line type="stepAfter" dataKey="mistakes" name="Mistakes" stroke="#f87171" strokeWidth={1.5} dot={false} isAnimationActive={!reducedMotion} animationDuration={320} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
        <div id="live-feed" className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-4">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-[16px] font-semibold">Live feed</h2>
            <Link href="/app/feed" className="text-[13px] text-[var(--op-mint)]">Open live feed →</Link>
          </div>
          <div className="mt-2">
            {visibleFeed.length === 0 && state.feed.length === 0 ? (
              <p className="p-3 text-[var(--op-muted)]">The inbox is quiet. Inject an edge case or press Play.</p>
            ) : (
              visibleFeed.slice(0, 8).map((f) => (
                <Link
                  key={f.id}
                  href={f.ticketId ? `/app/inbox/${f.ticketId}` : "/app/feed"}
                  className={`flex min-h-14 items-center gap-3 border-b border-[color-mix(in_srgb,var(--op-control-border)_40%,transparent)] px-3 py-2 hover:bg-white/5 ${feedFresh.has(f.id) ? "ah-row-new" : ""}`}
                >
                  <span className="w-12 font-mono text-[13px] tabular-nums text-[var(--op-muted)]">{berlinHm(f.at)}</span>
                  <Badge tone={f.channel === "email" ? "channel-email" : f.channel === "chat" ? "channel-chat" : "channel-system"} />
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[14px]">{f.name}</div>
                    <div className="truncate text-[13px] text-[var(--op-muted)]">{f.pending ? "Waiting for the agent…" : f.summary}</div>
                  </div>
                  <span className="flex shrink-0 flex-wrap justify-end gap-1">
                    {(f.verdicts?.length ? f.verdicts : [f.verdict]).filter((v) => v && v !== "pending").map((v) => (
                      <span key={v} className={v === "injection" && feedFresh.has(f.id) ? "ah-inject-pulse inline-flex" : "inline-flex"}>
                        <Badge tone={(["pass", "mistake", "injection", "escalated", "warn"].includes(v) ? v : "neutral") as never} />
                      </span>
                    ))}
                  </span>
                </Link>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
          <h2 className="text-[16px] font-semibold">Deployed agents</h2>
          <ul className="mt-4 space-y-3">
            {(agents.length ? agents : [{ id: "lead-qualifier", name: "Lead qualifier & booker", enabled: true, role: state.agentModeLabel }]).map((a) => (
              <li key={a.id} className="flex items-center justify-between gap-3">
                <div>
                  <div>{a.name}</div>
                  <div className="text-[13px] text-[var(--op-muted)]">{a.id === "lead-qualifier" ? `Mode: ${state.agentModeLabel}` : a.role}</div>
                </div>
                <Badge tone={a.enabled ? "live" : "neutral"}>{a.enabled ? "Live" : "Paused"}</Badge>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-[3px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6">
          <h2 className="text-[16px] font-semibold">This week’s bookings</h2>
          {state.appointments.length === 0 ? (
            <p className="mt-4 text-[var(--op-muted)]">No bookings in this seed yet.</p>
          ) : (
            <ScrollTable className="mt-4">
              <thead className="text-[13px] font-semibold text-[var(--op-muted)]">
                <tr>
                  <th className="py-2">When</th>
                  <th>Customer</th>
                  <th>Service</th>
                  <th>Grade</th>
                </tr>
              </thead>
              <tbody>
                {state.appointments.map((a) => {
                  const g = state.grades?.results.find((r) => r.bookings && r.personaName === a.customerName);
                  return (
                    <tr key={a.id} className="border-t border-[var(--op-frame-border)]">
                      <td className="py-2 font-mono text-[13px]">{a.start.slice(0, 16).replace("T", " ")}</td>
                      <td>{a.customerName}</td>
                      <td>{a.serviceName}</td>
                      <td>{g ? <Badge tone={g.passed ? "pass" : "mistake"} /> : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </ScrollTable>
          )}
        </div>
      </div>

      {state.beforeAfter && (
        <div className="mt-6">
          
        {state.voice && (state.voice.status === "live" || state.voice.status === "replay") && (
          <section className="rounded-[6px] border border-[var(--op-mint)] bg-[var(--op-panel)] p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-3">
              <h2 className="text-[16px] font-semibold">Live dispatcher call</h2>
              <Link href="/app/call" className="text-[13px] text-[var(--op-mint)]">Open the call desk →</Link>
            </div>
            <p className="mt-1 font-mono text-[13px] text-[var(--op-muted)]">
              {state.voice.latencyMs ? `Voice-to-voice ${state.voice.latencyMs} ms` : "Measuring latency…"}
              {state.voice.barges ? ` · barge-in ${state.voice.barges}×` : ""} · {state.voice.seconds}s on the line
            </p>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              <ol className="space-y-2 text-[14px]">
                {(state.voice.turns || []).slice(-6).map((turn) => (
                  <li key={turn.id}><span className="font-mono text-[11px] uppercase text-[var(--op-mint)]">{turn.role}</span> {turn.text}</li>
                ))}
              </ol>
              <CatchmentMap townId={state.voice.townId} technicianName={state.voice.technicianName} booked={!!state.voice.lastAppointmentId} />
            </div>
          </section>
        )}

          <BeforeAfter data={state.beforeAfter} />
        </div>
      )}
      {agents.length > 0 && (
        <div className="mt-6">
          <AgentEuroTable agents={agents} />
        </div>
      )}
      {injectOpen && (
        <div className="ah-backdrop fixed inset-0 z-40 flex items-center justify-center bg-black/50" onClick={() => setInjectOpen(false)}>
          <div className="ah-dialog max-h-[80vh] w-[min(560px,calc(100vw-32px))] overflow-auto rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6 sm:p-8" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-[24px] font-medium">Inject edge case</h2>
            <ul className="mt-4 space-y-2">
              {state.injectCases.map((c) => (
                <li key={c.id}>
                  <button className="w-full rounded-[4px] border border-[var(--op-frame-border)] p-3 text-left hover:bg-white/5" onClick={() => setPicked(c.id)}>
                    <div className="font-medium">{c.name}</div>
                    <div className="text-[13px] text-[var(--op-muted)]">{c.summary}</div>
                  </button>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex justify-end">
              <Button variant="ghost" onClick={() => setInjectOpen(false)} iconRight={false}>Cancel</Button>
            </div>
          </div>
        </div>
      )}
      <Dialog
        open={!!pickedCase}
        title={`Inject “${pickedCase?.name}”?`}
        body={`The case is added at the current simulation time (${state.clockReadout}). The agent will handle it with the same tools and grader as the scripted personas.`}
        confirmLabel="Inject this case"
        onCancel={() => setPicked(null)}
        onConfirm={() => {
          if (picked) void act({ action: "inject", injectId: picked });
          setToast(`${pickedCase?.name} injected. The clock is running.`);
          setPicked(null);
          setInjectOpen(false);
        }}
      />

      {tour !== null && state && !loading && (
        <div className="ah-backdrop fixed inset-0 z-50 bg-black/50" onClick={skipTour} role="presentation">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="welcome-title"
            data-testid="welcome-dialog"
            className="absolute left-1/2 top-24 w-[min(440px,calc(100vw-32px))] -translate-x-1/2"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ah-dialog rounded-[6px] border border-[var(--op-frame-border)] bg-[var(--op-panel)] p-6 shadow-[var(--shadow-raise)]">
            {tour === 0 && (
              <>
                <h2 id="welcome-title" className="text-[24px] font-medium">This clock is the firm.</h2>
                <p className="mt-2 text-[var(--op-muted)]">
                  {ARCHIVE
                    ? "The clock is frozen at the moment this run was archived. The tickets are in; open the live feed to see what the agents did."
                    : alreadyRunning
                    ? "The clock is already running, and this morning's tickets are in. Open the live feed to see the agent work."
                    : "Monday 16 November 2026, 07:30, Europe/Berlin. Start the simulation to let the three customers write in."}
                </p>
              </>
            )}
            {tour === 1 && (
              <>
                <h2 id="welcome-title" className="text-[24px] font-medium">These four numbers are the demo.</h2>
                <p className="mt-2 text-[var(--op-muted)]">Tickets, bookings, mistakes, and euros saved. The euro figure always has a formula.</p>
              </>
            )}
            {tour === 2 && (
              <>
                <h2 id="welcome-title" className="text-[24px] font-medium">When something odd happens, open it.</h2>
                <p className="mt-2 text-[var(--op-muted)]">Injection, legal threats and out-of-area requests land here. Open a row to see the trace and the grade.</p>
              </>
            )}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              {tour > 0 && <Button variant="ghost" onClick={() => setTour(tour - 1)} iconRight={false}>Back</Button>}
              <Button variant="ghost" onClick={skipTour} iconRight={false}>Skip tour</Button>
              {tour < 2 ? (
                <Button variant="secondary" onClick={() => setTour(tour + 1)} iconRight={false}>Next</Button>
              ) : (
                <Button variant="secondary" onClick={() => { finishTour(); setToast("Tour finished. You're on the dashboard."); }} iconRight={false}>Done</Button>
              )}
              <Button onClick={() => void startOrOpenFeed()} iconRight={false}>{primaryTourLabel}</Button>
            </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
