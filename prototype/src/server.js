import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runSimulation } from "./engine.js";
import { sim, company } from "./config.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "..", "public");
const dataDir = path.join(__dirname, "..", "data");

let state = null;
let running = false;
let currentSpec = process.env.SCENARIOS || "demo";

async function refresh(spec = currentSpec) {
  currentSpec = spec || "demo";
  running = true;
  try {
    state = await runSimulation(currentSpec);
    fs.mkdirSync(dataDir, { recursive: true });
    const slim = { ...state, seed: { ...state.seed, customers: undefined, customerCount: state.seed.counts.customers } };
    fs.writeFileSync(path.join(dataDir, "state.json"), JSON.stringify(slim, null, 2));
    fs.writeFileSync(
      path.join(dataDir, "seed.json"),
      JSON.stringify(
        {
          counts: state.seed.counts,
          services: state.seed.services,
          employees: state.seed.employees,
          customers: (await import("./seed.js")).buildSeed().customers,
          company: state.meta.company,
        },
        null,
        2
      )
    );
  } finally {
    running = false;
  }
  return state;
}

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

function send(res, status, body, type = "text/plain; charset=utf-8") {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
  });
  res.end(body);
}

function publicState() {
  if (!state) return null;
  const { seed, ...rest } = state;
  return {
    ...rest,
    seed: {
      counts: seed.counts,
      services: seed.services,
      employees: seed.employees,
      customersPreview: seed.customersPreview,
    },
  };
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === "/api/state" && req.method === "GET") {
    const spec = url.searchParams.get("scenarios") || currentSpec;
    if (!state || (url.searchParams.has("scenarios") && spec !== currentSpec)) await refresh(spec);
    if (!state) await refresh(spec);
    return send(res, 200, JSON.stringify(publicState()), "application/json; charset=utf-8");
  }
  if (url.pathname === "/api/reset" && (req.method === "POST" || req.method === "GET")) {
    const spec = url.searchParams.get("scenarios") || currentSpec;
    await refresh(spec);
    return send(res, 200, JSON.stringify(publicState()), "application/json; charset=utf-8");
  }
  if (url.pathname === "/api/health") {
    return send(
      res,
      200,
      JSON.stringify({ ok: true, company: company.shortName, ready: !!state, running }),
      "application/json; charset=utf-8"
    );
  }

  let filePath = path.join(publicDir, url.pathname === "/" ? "index.html" : url.pathname);
  if (!filePath.startsWith(publicDir)) return send(res, 403, "forbidden");
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    return send(res, 404, "not found");
  }
  const ext = path.extname(filePath);
  send(res, 200, fs.readFileSync(filePath), MIME[ext] || "application/octet-stream");
});

const port = sim.port;
refresh().then(() => {
  server.listen(port, "127.0.0.1", () => {
    const g = state.grade.summary;
    console.log(`${company.shortName} v1 prototype`);
    console.log(`Dashboard: http://127.0.0.1:${port}`);
    console.log(
      `Seed: ${state.seed.counts.customers} Kunden, ${state.seed.counts.employees} Mitarbeitende, ${state.seed.counts.services} Leistungen`
    );
    console.log(
      `Sim: ${g.tickets} Tickets, ${g.bookings} Buchungen, ${g.mistakes} Fehler, € ${g.eurosSaved} gespart (${state.meta.agentMode}, ${state.meta.elapsedMs} ms)`
    );
    console.log(company.footer);
  });
});
