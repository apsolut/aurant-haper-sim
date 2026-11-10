import { getRuntime } from "@aurant-haper/sim";

export const dynamic = "force-dynamic";

export async function GET() {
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
