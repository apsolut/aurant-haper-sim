/**
 * Standalone simulation worker.
 *
 * Production: run this process with DATABASE_URL set, and start the Next app
 * with AURANT_CLOCK=external so only one process advances the clock.
 *
 * Local dev: `npm run dev` keeps the clock in-process inside Next.js.
 * Do not run this worker against the same PGlite data directory at the same time.
 */
import http from "node:http";
import { getRuntime } from "@aurant-haper/sim";

const port = Number(process.env.WORKER_PORT || 8787);
const rt = getRuntime();
rt.startClock();
rt.persistNow();

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || "/", `http://127.0.0.1:${port}`);
  res.setHeader("content-type", "application/json");
  try {
    if (req.method === "GET" && url.pathname === "/health") {
      res.end(JSON.stringify({ ok: true, role: "worker", playing: rt.playing, simTime: new Date(rt.simTimeMs).toISOString() }));
      return;
    }
    if (req.method === "GET" && url.pathname === "/state") {
      res.end(JSON.stringify(rt.snapshot()));
      return;
    }
    if (req.method === "POST" && url.pathname === "/sim") {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c as Buffer);
      const body = JSON.parse(Buffer.concat(chunks).toString() || "{}") as {
        action?: string;
        speed?: 1 | 5 | 20 | 60;
        seed?: number;
        scenarios?: string;
        injectId?: string;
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
          if (body.injectId) rt.inject(body.injectId);
          break;
        default:
          res.statusCode = 400;
          res.end(JSON.stringify({ error: "unknown action" }));
          return;
      }
      res.end(JSON.stringify(rt.snapshot()));
      return;
    }
    res.statusCode = 404;
    res.end(JSON.stringify({ error: "not found" }));
  } catch (err) {
    res.statusCode = 500;
    res.end(JSON.stringify({ error: (err as Error).message }));
  }
});

server.listen(port, "127.0.0.1", () => {
  console.log(`[worker] simulation clock ready on http://127.0.0.1:${port}`);
  console.log(`[worker] playing=${rt.playing} sim=${new Date(rt.simTimeMs).toISOString()}`);
});
