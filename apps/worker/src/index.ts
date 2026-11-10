/**
 * Standalone simulation worker.
 *
 * Production: DATABASE_URL=… npm run worker
 *             DATABASE_URL=… AURANT_CLOCK=external WORKER_URL=http://127.0.0.1:8787 npm start
 *
 * Local dev keeps the clock in-process (`npm run dev`). Do not point this
 * worker and the in-process clock at the same PGlite directory.
 */
import http from "node:http";
import {
  applyCompanyOverlay,
  getRuntime,
  invokeIntegrationTool,
  verifyN8nSecret,
  writeSettingsOverlay,
  type SimSpeed,
} from "@aurant-haper/sim";

const port = Number(process.env.WORKER_PORT || 8787);
const rt = getRuntime();
rt.startClock();
rt.persistNow();

async function readJson(req: http.IncomingMessage) {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const raw = Buffer.concat(chunks).toString() || "{}";
  return JSON.parse(raw);
}

function sendJson(res: http.ServerResponse, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader("content-type", "application/json");
  res.end(JSON.stringify(body));
}

function sse(res: http.ServerResponse) {
  res.writeHead(200, {
    "Content-Type": "text/event-stream",
    "Cache-Control": "no-cache, no-transform",
    Connection: "keep-alive",
  });
  const write = (data: unknown) => res.write(`data: ${JSON.stringify(data)}\n\n`);
  write({ type: "state", snapshot: rt.snapshot() });
  const un = rt.on((ev) => {
    if (ev.type === "clock") {
      const snap = rt.snapshot();
      write({ type: "clock", iso: ev.iso, readout: snap.clockReadout, zone: snap.clockZone });
    } else {
      write({ ...ev, snapshot: rt.snapshot() });
    }
  });
  const ping = setInterval(() => write({ type: "ping" }), 15000);
  reqOnClose(res, () => {
    un();
    clearInterval(ping);
  });
}

function reqOnClose(res: http.ServerResponse, fn: () => void) {
  res.on("close", fn);
  res.on("finish", fn);
}

async function handle(req: http.IncomingMessage, res: http.ServerResponse) {
  const url = new URL(req.url || "/", `http://127.0.0.1:${port}`);
  const method = req.method || "GET";
  try {
    if (method === "GET" && url.pathname === "/health") {
      sendJson(res, 200, { ok: true, role: "worker", playing: rt.playing, simTime: new Date(rt.simTimeMs).toISOString() });
      return;
    }
    if (method === "GET" && url.pathname === "/state") {
      sendJson(res, 200, rt.snapshot());
      return;
    }
    if (method === "GET" && url.pathname === "/events") {
      sse(res);
      return;
    }
    if (method === "POST" && url.pathname === "/sim") {
      const body = (await readJson(req)) as {
        action?: string;
        speed?: SimSpeed;
        seed?: number;
        scenarios?: string;
        injectId?: string;
        enabled?: boolean;
        providerId?: "stub" | "openai" | "anthropic";
      };
      switch (body.action) {
        case "play":
          rt.play();
          break;
        case "pause":
          rt.pause();
          break;
        case "speed":
          if (body.speed) rt.setSpeed(body.speed);
          break;
        case "reset":
          rt.reset(body.seed ?? rt.seedValue, body.scenarios ?? rt.scenarioSpec);
          break;
        case "jump":
          rt.jumpToNextEvent();
          break;
        case "runToEnd":
          await rt.runToEnd();
          break;
        case "inject":
          if (!body.injectId) return sendJson(res, 400, { error: "injectId required" });
          rt.inject(body.injectId);
          break;
        case "setAgent":
          rt.agentEnabled = body.enabled !== false;
          break;
        case "setProvider":
          rt.providerId = body.providerId || "stub";
          break;
        default:
          return sendJson(res, 400, { error: "unknown action" });
      }
      sendJson(res, 200, rt.snapshot());
      return;
    }
    if (method === "POST" && url.pathname === "/settings") {
      const body = (await readJson(req)) as {
        company?: Record<string, string>;
        economics?: Record<string, number>;
        openingHours?: Record<string, { open: number; close: number; label: string } | null>;
        serviceArea?: { places?: Array<{ plz: string; city: string; landkreis?: string; inArea: boolean }> };
        appearance?: { theme?: "dark" | "light" | "system"; reduceMotion?: boolean };
        providerId?: "stub" | "openai" | "anthropic";
        agentEnabled?: boolean;
      };
      if (body.company || body.economics || body.openingHours || body.serviceArea) {
        const overlay = applyCompanyOverlay({
          company: body.company as never,
          economics: body.economics as never,
          openingHours: body.openingHours as never,
          serviceArea: body.serviceArea as never,
        });
        writeSettingsOverlay({
          company: overlay.company,
          economics: overlay.economics,
          openingHours: overlay.openingHours,
          serviceArea: overlay.serviceArea,
        });
      }
      if (body.appearance?.theme) rt.theme = body.appearance.theme;
      if (typeof body.appearance?.reduceMotion === "boolean") rt.reduceMotion = body.appearance.reduceMotion;
      if (body.providerId) rt.providerId = body.providerId;
      if (typeof body.agentEnabled === "boolean") rt.agentEnabled = body.agentEnabled;
      rt.persistNow();
      sendJson(res, 200, { ok: true, snapshot: rt.snapshot() });
      return;
    }
    if (method === "POST" && url.pathname === "/world/inbound") {
      const body = (await readJson(req)) as {
        name: string;
        email?: string;
        phone?: string;
        city?: string;
        body: string;
        channel: "email" | "chat";
        subject?: string;
      };
      const id = rt.inboundFromWorld(body);
      sendJson(res, 200, { ok: true, id });
      return;
    }
    if (method === "POST" && url.pathname === "/world/chat") {
      const body = (await readJson(req)) as { name?: string; message?: string };
      if (!rt.agentEnabled) {
        sendJson(res, 200, { ok: false, offline: true, reply: "Der Chat ist gerade nicht besetzt. Rufen Sie 04500 90 40 00 an." });
        return;
      }
      const id = rt.inboundFromWorld({
        name: body.name || "Website-Chat",
        channel: "chat",
        body: body.message || "",
        subject: "Chat",
      });
      await new Promise((r) => setTimeout(r, 80));
      const ev = rt.snapshot().messages.filter((m) => m.role === "agent").at(-1);
      sendJson(res, 200, { ok: true, id, reply: ev?.body || "" });
      return;
    }
    if (method === "POST" && url.pathname.startsWith("/integrations/tools/")) {
      const header = String(req.headers["x-n8n-secret"] || "");
      if (!verifyN8nSecret(header)) return sendJson(res, 401, { error: "unauthorized" });
      const name = url.pathname.split("/").pop() || "";
      const body = (await readJson(req)) as { args?: Record<string, unknown>; ticketId?: string };
      const result = invokeIntegrationTool(rt.crm, name, body.args || body, {
        ticketId: body.ticketId,
        simTime: new Date(rt.simTimeMs).toISOString(),
      });
      if (!result.ok) return sendJson(res, 400, result);
      rt.persistNow();
      sendJson(res, 200, result);
      return;
    }
    sendJson(res, 404, { error: "not found" });
  } catch (err) {
    sendJson(res, 500, { error: (err as Error).message });
  }
}

const server = http.createServer((req, res) => {
  void handle(req, res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`[worker] simulation clock ready on http://127.0.0.1:${port}`);
  console.log(`[worker] playing=${rt.playing} sim=${new Date(rt.simTimeMs).toISOString()}`);
});
