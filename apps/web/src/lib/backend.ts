import { getRuntime } from "@aurant-haper/sim";

export function usesExternalClock() {
  return process.env.AURANT_CLOCK === "external";
}

export function workerOrigin() {
  return (process.env.WORKER_URL || "http://127.0.0.1:8787").replace(/\/$/, "");
}

async function workerFetch(path: string, init?: RequestInit) {
  const res = await fetch(`${workerOrigin()}${path}`, {
    ...init,
    cache: "no-store",
  });
  return res;
}

export async function getSnapshot() {
  if (usesExternalClock()) {
    const res = await workerFetch("/state");
    if (!res.ok) throw new Error(`worker /state ${res.status}`);
    return res.json();
  }
  return getRuntime().snapshot();
}

export async function postWorker(path: string, body: unknown, headers?: HeadersInit) {
  const res = await workerFetch(path, {
    method: "POST",
    headers: { "content-type": "application/json", ...(headers || {}) },
    body: JSON.stringify(body ?? {}),
  });
  const json = await res.json().catch(() => ({ error: `worker ${path} ${res.status}` }));
  return { status: res.status, json };
}

export async function proxySse(): Promise<Response> {
  if (!usesExternalClock()) {
    return localSse();
  }
  const res = await workerFetch("/events", { headers: { accept: "text/event-stream" } });
  if (!res.ok || !res.body) {
    return new Response(JSON.stringify({ error: `worker /events ${res.status}` }), { status: 502 });
  }
  return new Response(res.body, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}

function localSse() {
  const runtime = getRuntime();
  const encoder = new TextEncoder();
  let cleanup: () => void = () => {};
  const stream = new ReadableStream({
    start(controller) {
      const send = (data: unknown) => {
        try {
          controller.enqueue(encoder.encode(`data: ${JSON.stringify(data)}\n\n`));
        } catch {
          /* closed */
        }
      };
      send({ type: "state", snapshot: runtime.snapshot() });
      const un = runtime.on((ev) => {
        if (ev.type === "clock") {
          const snap = runtime.snapshot();
          send({ type: "clock", iso: ev.iso, readout: snap.clockReadout, zone: snap.clockZone });
        } else if (ev.type === "voice") {
          send({ type: "voice", voice: ev.voice });
        } else {
          send({ ...ev, snapshot: runtime.snapshot() });
        }
      });
      const ping = setInterval(() => send({ type: "ping" }), 15000);
      cleanup = () => {
        un();
        clearInterval(ping);
      };
    },
    cancel() {
      cleanup();
    },
  });
  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
