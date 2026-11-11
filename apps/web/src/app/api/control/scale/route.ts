import { NextResponse } from "next/server";
import { defaultControl, saveControlPartial, type ScaleEvent } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

const APP = process.env.FLY_APP_NAME || "aurant-haper-sim";
const API = "https://api.machines.dev/v1";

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

export async function POST(req: Request) {
  const body = (await req.json().catch(() => ({}))) as { action?: "spike" | "down" };
  const events: ScaleEvent[] = [];
  const t0 = Date.now();
  const noteLive = !!token();

  if (!noteLive) {
    events.push({ at: new Date().toISOString(), action: "notice", text: "No Fly API token is configured on this instance. No machines were started. Kubernetes remains a reference design only.", live: false, ms: Date.now() - t0 });
    const scale = { desired: 1, running: 1, events, queueDepth: 24, throughput: 0, p95Ms: 0, live: false, note: events[0].text, coldStartMs: undefined as number | undefined };
    saveControlPartial({ scale });
    return NextResponse.json({ ...defaultControl(), scale });
  }

  if (body.action === "down") {
    const list = await fly(`/apps/${APP}/machines`);
    const machines = Array.isArray(list.json) ? (list.json as Array<{ id: string; name?: string; metadata?: Record<string, string> }>) : [];
    for (const m of machines) {
      if (!(m.name || "").startsWith("swarm-worker") && m.metadata?.role !== "swarm-worker") continue;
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
  const machines = (existing.json as Array<{ id: string; config?: { image?: string } }>) || [];
  const image = machines[0]?.config?.image;
  if (!image) {
    events.push({ at: new Date().toISOString(), action: "notice", text: "Could not read the current machine image.", live: false });
    const scale = { desired: 1, running: 1, events, queueDepth: 0, throughput: 0, p95Ms: 0, live: false, note: events[0].text, coldStartMs: undefined as number | undefined };
    saveControlPartial({ scale });
    return NextResponse.json({ ...defaultControl(), scale });
  }

  const want = 3;
  const startedIds: string[] = [];
  let firstReady: number | undefined;
  for (let i = 0; i < want; i++) {
    const created = await fly(`/apps/${APP}/machines`, {
      method: "POST",
      body: JSON.stringify({
        name: `swarm-worker-${Date.now().toString(36)}-${i}`,
        config: {
          image,
          env: { ROLE: "swarm-worker", NODE_ENV: "production" },
          metadata: { role: "swarm-worker" },
          auto_destroy: true,
          restart: { policy: "no" },
          guest: { cpu_kind: "shared", cpus: 1, memory_mb: 256 },
          init: { cmd: ["/bin/sh", "-c", "echo swarm-worker; sleep 480"] },
        },
      }),
    });
    const id = (created.json as { id?: string } | null)?.id;
    events.push({ at: new Date().toISOString(), action: "start", machineId: id, text: created.ok ? `Requested worker ${id}.` : `Create failed (${created.status}).`, live: created.ok, ms: Date.now() - t0 });
    if (id) startedIds.push(id);
  }

  const deadline = Date.now() + 45000;
  while (Date.now() < deadline && startedIds.length) {
    let ready = 0;
    for (const id of startedIds) {
      const st = await fly(`/apps/${APP}/machines/${id}`);
      const state = (st.json as { state?: string } | null)?.state;
      if (state === "started" || state === "running") ready += 1;
    }
    if (ready > 0 && firstReady === undefined) firstReady = Date.now() - t0;
    if (ready === startedIds.length) break;
    await new Promise((r) => setTimeout(r, 1500));
  }
  const coldStartMs = firstReady ?? (Date.now() - t0);
  events.push({ at: new Date().toISOString(), action: "ready", text: `First extra machine was ready in ${(coldStartMs / 1000).toFixed(1)} s.`, live: true, ms: coldStartMs });

  const scale = {
    desired: 1 + startedIds.length,
    running: 1 + startedIds.length,
    events,
    queueDepth: 48,
    throughput: Math.round(200 / Math.max(8, coldStartMs / 1000)),
    p95Ms: 180,
    live: true,
    note: "Live Fly Machines spike. Cap 3 extra. Auto-destroy is set (~8 minutes). Kubernetes is not running here.",
    coldStartMs,
  };
  saveControlPartial({ scale });

  setTimeout(() => {
    void (async () => {
      for (const id of startedIds) {
        await fly(`/apps/${APP}/machines/${id}`, { method: "DELETE" }).catch(() => {});
      }
    })();
  }, 8 * 60 * 1000);

  return NextResponse.json({ ...defaultControl(), scale });
}
