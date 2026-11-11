#!/usr/bin/env node
// Smoke-test a served static archive: every exported route returns 200 with no
// console errors, the archive banner is present, and media files are reachable.
// Usage: BASE=http://localhost:4310 node scripts/archive-smoke.mjs [--screens dir]
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const web = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const out = path.join(web, "out");
const base = (process.env.BASE || "http://localhost:4310").replace(/\/$/, "");
const shotsIdx = process.argv.indexOf("--screens");
const shots = shotsIdx > 0 ? process.argv[shotsIdx + 1] : null;

const routes = [];
const walk = (d) => {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!["_next", "archive", "media", "voice", "mockups"].includes(e.name)) walk(p); }
    else if (e.name.endsWith(".html") && e.name !== "404.html" && !e.name.startsWith("_")) {
      const rel = "/" + path.relative(out, p).replace(/\.html$/, "").replace(/(^|\/)index$/, "");
      routes.push(rel === "/" ? "/" : rel.replace(/\/$/, ""));
    }
  }
};
walk(out);
routes.sort();
const media = ["/demo-llm.mp4", "/media/wow-call.mp4", "/media/next-level.mp4", "/media/micro-animations.mp4",
  "/voice/replays/huber-booking.mp3", "/voice/replays/gas-emergency.mp3", "/voice/replays/dialect-english.mp3",
  "/archive/api/state.json", "/archive/attacks.json"];

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const failures = [];
for (const m of media) {
  const r = await ctx.request.get(base + m);
  if (r.status() !== 200) failures.push(`${m} -> ${r.status()}`);
}
let ok = 0;
for (const route of process.env.ONLY_SCREENS ? [] : routes) {
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });
  page.on("pageerror", (err) => errors.push(String(err)));
  page.on("response", (res) => { if (res.status() >= 400 && !res.url().endsWith(".mp3") && !res.url().endsWith(".mp4")) errors.push(`${res.status()} ${res.url()}`); });
  const res = await page.goto(base + route, { waitUntil: "networkidle" });
  const status = res?.status() ?? 0;
  const banner = await page.locator('[data-testid="archive-banner"]').count();
  const footer = await page.getByText("Fiktives Unternehmen. Alle Daten simuliert.").count();
  if (status !== 200 || errors.length || !banner || !footer) {
    failures.push(`${route} status=${status} banner=${banner} footer=${footer} ${errors.slice(0, 3).join(" | ")}`);
  } else ok++;
  await page.close();
}
if (shots) {
  fs.mkdirSync(shots, { recursive: true });
  for (const [route, name, act] of [
    ["/", "landing-1440.png"],
    ["/app/call", "call-1440.png"],
    ["/app/attack", "attack-replay-1440.png", async (p) => { await p.getByRole("button", { name: "Replay recorded run" }).click(); await p.waitForTimeout(600); }],
    ["/app", "dashboard-1440.png"],
  ]) {
    const p = await ctx.newPage();
    await p.goto(base + route, { waitUntil: "networkidle" });
    await p.waitForTimeout(800);
    if (act) await act(p);
    await p.screenshot({ path: path.join(shots, name) });
    await p.close();
  }
}
await browser.close();
console.log(`${ok}/${routes.length} routes OK, ${media.length} media/data files checked`);
if (failures.length) { console.log("FAILURES:\n" + failures.join("\n")); process.exit(1); }
