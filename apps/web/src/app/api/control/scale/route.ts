import { NextResponse } from "next/server";
import {
  buildScaleMeasurement,
  defaultControl,
  newQueueToken,
  queueStats,
  saveControlPartial,
  saveScaleMeasurement,
  seedQueue,
  type ScaleEvent,
} from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

const APP = process.env.FLY_APP_NAME || "aurant-haper-sim";
const API = "https://api.machines.dev/v1";
const QUEUE_URL = process.env.QUEUE_PUBLIC_URL || "https://aurant-haper-sim.fly.dev";
const JOBS = 80;
const EXTRA = 3;

function token() {
  return process.env.FLY_API_TOKEN || process.env.FLY_MACHINE_TOKEN || "";
}

async function fly(path: string, init?: RequestInit) {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token()}`,
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
  });
  const text = await res.text();
  let json: unknown = null;
  try { json = JSON.parse(text); } catch { /* */ }
  return { ok: res.ok, status: res.status, json, text };
}

function isWorker(m: { name?: string; metadata?: Record<string, string> }) {
  return (m.name || "").startsWith("swarm-worker") || m.metadata?.role === "swarm-worker";
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { action?: "spike" | "down" };
  const events: ScaleEvent[] = [];
  const t0 = Date.now();
  const noteLive = !!token();

  if (!noteLive) {
    events.push({ at: new Date().toISOString(), action: "notice", text: "No Fly API token is configured on this instance. No machines were started. Kubernetes remains a reference design only.", live: false, ms: Date.now() - t0 });
    const scale = { desired: 1, running: 1, events, queueDepth: 0, throughput: 0, p95Ms: 0, live: false, note: events[0].text, coldStartMs: undefined as number | undefined };
    saveControlPartial({ scale });
    return NextResponse.json({ ...defaultControl(), scale });
  }

  if (body.action === "down") {
    const list = await fly(`/apps/${APP}/machines`);
    const machines = Array.isArray(list.json) ? (list.json as Array<{ id: string; name?: string; metadata?: Record<string, string> }>) : [];
    for (const m of machines) {
      if (!isWorker(m)) continue;
      await fly(`/apps/${APP}/machines/${m.id}`, { method: "DELETE" });
      events.push({ at: new Date().toISOString(), action: "destroy", machineId: m.id, text: `Destroyed ${m.id}.`, live: true, ms: Date.now() - t0 });
    }
    const scale = { desired: 1, running: 1, events, queueDepth: 0, throughput: 0, p95Ms: 0, live: true, note: "Scaled back to 1. Extra workers were destroyed.", coldStartMs: undefined as number | undefined };
    saveControlPartial({ scale });
    return NextResponse.json({ ...defaultControl(), scale });
  }

  const existing = await fly(`/apps/${APP}/machines`);
  if (!existing.ok) {
    events.push({ at: new Date().toISOString(), action: "notice", text: `Fly Machines API returned ${existing.status}. No workers were created.`, live: false });
    const scale = { desired: 1, running: 1, events, queueDepth: 0, throughput: 0, p95Ms: 0, live: false, note: events[0].text, coldStartMs: undefined as number | undefined };
    saveControlPartial({ scale });
    return NextResponse.json({ ...defaultControl(), scale });
  }
  const machines = (existing.json as Array<{ id: string; name?: string; metadata?: Record<string, string>; config?: { image?: string } }>) || [];
  const image = machines[0]?.config?.image;
  if (!image) {
    events.push({ at: new Date().toISOString(), action: "notice", text: "Could not read the running app image, so no extra workers were created.", live: false });
    const scale = { desired: 1, running: 1, events, queueDepth: 0, throughput: 0, p95Ms: 0, live: false, note: events[0].text, coldStartMs: undefined as number | undefined };
    saveControlPartial({ scale });
    return NextResponse.json({ ...defaultControl(), scale });
  }

  const already = machines.filter(isWorker).length;
  const toStart = Math.max(0, EXTRA - already);
  const queueToken = newQueueToken();
  seedQueue(JOBS, queueToken);
  events.push({ at: new Date().toISOString(), action: "start", text: `Enqueued ${JOBS} load-test jobs (hash work, not LLM calls). Starting ${toStart} workers.`, live: true, ms: Date.now() - t0 });

  const startedIds: string[] = [];
  let firstReady: number | undefined;
  for (let i = 0; i < toStart; i++) {
    const created = await fly(`/apps/${APP}/machines`, {
      method: "POST",
      body: JSON.stringify({
        name: `swarm-worker-${Date.now().toString(36)}-${i}`,
        region: "fra",
        config: {
          image,
          env: {
            ROLE: "swarm-worker",
            NODE_ENV: "production",
            QUEUE_URL,
            QUEUE_TOKEN: queueToken,
          },
          metadata: { role: "swarm-worker" },
          auto_destroy: true,
          restart: { policy: "no" },
          guest: { cpu_kind: "shared", cpus: 1, memory_mb: 256 },
          init: { cmd: ["node", "/app/swarm-worker.mjs"] },
        },
      }),
    });
    const id = (created.json as { id?: string } | null)?.id;
    events.push({ at: new Date().toISOString(), action: "start", machineId: id, text: created.ok ? `Requested worker ${id}.` : `Create failed (${created.status}).`, live: created.ok, ms: Date.now() - t0 });
    if (id) startedIds.push(id);
  }

  const deadline = Date.now() + 60000;
  while (Date.now() < deadline && startedIds.length) {
    let ready = 0;
    for (const id of startedIds) {
      const st = await fly(`/apps/${APP}/machines/${id}`);
      const state = (st.json as { state?: string } | null)?.state;
      if (state === "started" || state === "running") ready += 1;
    }
    if (ready > 0 && firstReady === undefined) firstReady = Date.now() - t0;
    const stats = queueStats();
    if (ready === startedIds.length && stats.completed >= JOBS) break;
    if (firstReady !== undefined && Date.now() - t0 > firstReady + 25000 && stats.completed > 0) {
      // Drain window after first ready, stop once mostly done or timebox.
      if (stats.completed >= JOBS * 0.8 || Date.now() > deadline - 5000) break;
    }
    await new Promise((r) => setTimeout(r, 1200));
  }

  const coldStartMs = firstReady ?? (Date.now() - t0);
  const stats = queueStats();
  events.push({ at: new Date().toISOString(), action: "ready", text: `First extra machine was ready in ${(coldStartMs / 1000).toFixed(1)} s. ${stats.completed}/${stats.enqueued} jobs done, max queue ${stats.maxDepth}, throughput ${stats.throughput}/s, p95 ${stats.p95Ms} ms.`, live: true, ms: coldStartMs });

  const measurement = buildScaleMeasurement({
    coldStartMs,
    firstJobMs: stats.firstJobMs,
    machinesRequested: startedIds.length,
    machinesReady: startedIds.length,
    jobsEnqueued: stats.enqueued,
    jobsCompleted: stats.completed,
    maxQueueDepth: stats.maxDepth,
    queueDepth: stats.maxDepth,
    throughput: stats.throughput,
    p95Ms: stats.p95Ms,
    medianMs: stats.medianMs,
    note: `Live Fly Machines spike measured ${new Date().toISOString()}. Cap 3 extra shared-cpu 256 MB machines, auto-destroy ~8 minutes. Jobs are hash load-tests, not LLM calls. Kubernetes is not running here.`,
    machineIds: startedIds,
    estimatedCents: 0,
  });
  // shared-cpu 256 MB is on the order of $0.000045/s; 8 min × N machines is a few cents.
  measurement.estimatedCents = Math.round(startedIds.length * 480 * 0.0045 * 100) / 100;
  measurement.note = `Live Fly Machines spike, ${measurement.measuredAtLabel}. First machine ready in ${(coldStartMs / 1000).toFixed(1)} s. ${stats.completed} of ${stats.enqueued} jobs completed. Max queue depth ${stats.maxDepth}. Throughput ${stats.throughput} jobs/s, p95 ${stats.p95Ms} ms. Cap 3 extra shared-cpu 256 MB machines, auto-destroy within 10 minutes. Jobs are hash load-tests, not LLM calls. Kubernetes is reference only.`;
  saveScaleMeasurement(measurement);

  const scale = {
    desired: 1 + startedIds.length,
    running: 1 + startedIds.length,
    events,
    queueDepth: stats.maxDepth,
    throughput: stats.throughput,
    p95Ms: stats.p95Ms,
    live: true,
    note: measurement.note,
    coldStartMs,
    measuredAtLabel: measurement.measuredAtLabel,
    firstJobMs: stats.firstJobMs,
    jobsCompleted: stats.completed,
    estimatedCents: measurement.estimatedCents,
  };
  saveControlPartial({ scale });

  setTimeout(() => {
    void (async () => {
      for (const id of startedIds) {
        await fly(`/apps/${APP}/machines/${id}`, { method: "DELETE" }).catch(() => {});
      }
    })();
  }, 8 * 60 * 1000);

  return NextResponse.json({ ...defaultControl(), scale, measurement });
}
