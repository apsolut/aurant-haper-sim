import { spawn } from "node:child_process";
import path from "node:path";
import fs from "node:fs";
import http from "node:http";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, "..");
const out = path.resolve(process.argv[2] || path.join(root, "data", "dashboard.png"));
const port = process.env.PORT || "3100";
const url = `http://127.0.0.1:${port}/`;
const dbgPort = process.env.CDP_PORT || "9223";

function getJson(u) {
  return new Promise((resolve, reject) => {
    const req = http.get(u, (res) => {
      let d = "";
      res.on("data", (c) => (d += c));
      res.on("end", () => {
        try {
          resolve(JSON.parse(d));
        } catch (e) {
          reject(e);
        }
      });
    });
    req.on("error", reject);
  });
}

function waitHttp(u, tries = 50) {
  return new Promise((resolve, reject) => {
    const tick = (n) => {
      const req = http.get(u, (res) => {
        res.resume();
        if (res.statusCode === 200) resolve();
        else if (n <= 0) reject(new Error("not ready " + u));
        else setTimeout(() => tick(n - 1), 150);
      });
      req.on("error", () => (n <= 0 ? reject(new Error("not up " + u)) : setTimeout(() => tick(n - 1), 150)));
    };
    tick(tries);
  });
}

function cdpSession(wsUrl) {
  return new Promise((resolve, reject) => {
    const ws = new WebSocket(wsUrl);
    let id = 0;
    const pending = new Map();
    const events = [];
    ws.addEventListener("open", () => {
      const send = (method, params = {}) =>
        new Promise((res, rej) => {
          const n = ++id;
          pending.set(n, { res, rej });
          ws.send(JSON.stringify({ id: n, method, params }));
        });
      ws.addEventListener("message", (ev) => {
        const msg = JSON.parse(ev.data);
        if (msg.id && pending.has(msg.id)) {
          const { res, rej } = pending.get(msg.id);
          pending.delete(msg.id);
          if (msg.error) rej(new Error(JSON.stringify(msg.error)));
          else res(msg.result);
        } else if (msg.method) {
          events.push(msg);
        }
      });
      resolve({ send, close: () => ws.close() });
    });
    ws.addEventListener("error", reject);
  });
}

async function main() {
  let child = null;
  let ready = false;
  try {
    await waitHttp(`http://127.0.0.1:${port}/api/health`, 3);
    ready = true;
  } catch {}
  if (!ready) {
    child = spawn(process.execPath, [path.join(root, "src", "server.js")], {
      cwd: root,
      env: process.env,
      stdio: "inherit",
    });
    await waitHttp(`http://127.0.0.1:${port}/api/health`);
  }

  const chrome =
    process.env.CHROME ||
    ["/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/opt/ungoogled-chromium/chrome"].find((p) =>
      fs.existsSync(p)
    );
  if (!chrome) throw new Error("Chrome not found");

  const chromeProc = spawn(
    chrome,
    [
      "--headless=new",
      "--disable-gpu",
      "--no-sandbox",
      "--hide-scrollbars",
      "--font-render-hinting=none",
      `--remote-debugging-port=${dbgPort}`,
      "--remote-allow-origins=*",
      `--window-size=1440,900`,
      "about:blank",
    ],
    { stdio: "ignore" }
  );
  await waitHttp(`http://127.0.0.1:${dbgPort}/json/version`);
  let page = null;
  for (let i = 0; i < 20 && !page; i++) {
    const list = await getJson(`http://127.0.0.1:${dbgPort}/json/list`);
    page = (list || []).find((t) => t.type === "page" && t.webSocketDebuggerUrl);
    if (!page) await new Promise((r) => setTimeout(r, 150));
  }
  if (!page) {
    // Create a tab
    page = await getJson(`http://127.0.0.1:${dbgPort}/json/new?${new URLSearchParams({ url: "about:blank" })}`);
  }
  const { send, close } = await cdpSession(page.webSocketDebuggerUrl);

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: 1100,
    deviceScaleFactor: 2,
    mobile: false,
  });
  await send("Page.navigate", { url });
  await send("Page.loadEventFired").catch(() => {});
  // Poll until the KPI is filled and fonts are ready.
  for (let i = 0; i < 40; i++) {
    const r = await send("Runtime.evaluate", {
      expression:
        "Promise.all([document.fonts.ready, new Promise(r => setTimeout(r, 50))]).then(() => document.getElementById('kpi-tickets')?.textContent || '')",
      awaitPromise: true,
    });
    const val = r.result?.value;
    if (val && val !== "—") break;
    await new Promise((res) => setTimeout(res, 150));
  }
  await new Promise((res) => setTimeout(res, 400));
  const metrics = await send("Page.getLayoutMetrics");
  const h = Math.ceil(metrics.contentSize?.height || 2200);
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1440,
    height: Math.max(h, 1100),
    deviceScaleFactor: 2,
    mobile: false,
  });
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: true,
    fromSurface: true,
  });
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, Buffer.from(shot.data, "base64"));
  console.log(`Wrote ${out} (${fs.statSync(out).size} bytes, height=${h}px)`);
  close();
  chromeProc.kill("SIGTERM");
  if (child) child.kill("SIGTERM");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
