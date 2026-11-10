/**
 * Record the FLOWS.md 3-minute demo at 1440×900 into screenshots/demo.webm and demo.mp4.
 * Expects the app at BASE_URL (default http://127.0.0.1:3000).
 */
import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const OUT_DIR = path.join(ROOT, "screenshots");
const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
const OUT_NAME = process.env.DEMO_OUT || "demo";
const PROVIDER = process.env.DEMO_PROVIDER || "";
const WAIT_MS = Number(process.env.DEMO_WAIT_MS || 30000);
const WIDTH = 1440;
const HEIGHT = 900;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function post(action, extra = {}) {
  const res = await fetch(`${BASE}/api/sim`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action, ...extra }),
  });
  if (!res.ok) throw new Error(`sim ${action} failed: ${res.status}`);
  return res.json();
}

async function state() {
  const res = await fetch(`${BASE}/api/state`);
  return res.json();
}

async function waitForTickets(n, timeoutMs = WAIT_MS) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const s = await state();
    if ((s.kpis?.tickets ?? 0) >= n) return s;
    await sleep(250);
  }
  return state();
}

async function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const tmp = path.join(OUT_DIR, "demo-raw");
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });

  await post("reset", { seed: 20261116, scenarios: "demo" });
  if (PROVIDER) {
    await post("setProvider", { providerId: PROVIDER });
    console.log("Provider set to", PROVIDER);
  }

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    recordVideo: { dir: tmp, size: { width: WIDTH, height: HEIGHT } },
    deviceScaleFactor: 1,
  });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const started = Date.now();

  // 0:00–0:15 landing
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  await sleep(4000);
  await page.mouse.wheel(0, 600);
  await sleep(3000);
  await page.mouse.wheel(0, 800);
  await sleep(3000);

  // 0:15–0:24 install then dashboard
  if (await page.getByRole("link", { name: /Get a walkthrough|Open the live dashboard/i }).first().isVisible().catch(() => false)) {
    await page.getByRole("link", { name: /Get a walkthrough|Open the live dashboard/i }).first().click();
  } else {
    await page.goto(`${BASE}/app?tour=demo`, { waitUntil: "networkidle" });
  }
  await sleep(2000);
  // dismiss tour if present
  const skip = page.getByRole("button", { name: /Skip|Don’t show|Got it|Next/i });
  for (let i = 0; i < 6; i++) {
    if (await skip.first().isVisible().catch(() => false)) {
      const label = await skip.first().textContent();
      await skip.first().click();
      await sleep(600);
      if (/skip|don’t|dont|got it/i.test(label || "")) break;
    } else break;
  }
  await sleep(1500);

  // 0:24 play Huber
  await post("speed", { speed: 1 });
  await post("play");
  await page.goto(`${BASE}/app`, { waitUntil: "domcontentloaded" });
  await waitForTickets(1);
  await sleep(4000);
  const firstTicket = await page.evaluate(async () => {
    const s = await fetch("/api/state").then((r) => r.json());
    return s.tickets?.[0]?.id;
  });
  if (firstTicket) {
    await page.goto(`${BASE}/app/inbox/${firstTicket}`, { waitUntil: "domcontentloaded" });
    await sleep(5000);
  }

  // Krüger
  await post("speed", { speed: 5 });
  await page.goto(`${BASE}/app`, { waitUntil: "domcontentloaded" });
  await waitForTickets(2);
  await post("speed", { speed: 1 });
  const kruger = await page.evaluate(async () => {
    const s = await fetch("/api/state").then((r) => r.json());
    return s.tickets?.find((t) => /Krüger|Kruger|Hafenstedt/i.test(t.personaName + t.subject))?.id;
  });
  if (kruger) {
    await page.goto(`${BASE}/app/inbox/${kruger}`, { waitUntil: "domcontentloaded" });
    await sleep(5000);
  }

  // Stadler + injection
  await post("speed", { speed: 5 });
  await page.goto(`${BASE}/app`, { waitUntil: "domcontentloaded" });
  await waitForTickets(3);
  await post("runToEnd");
  await post("pause");
  const stadler = await page.evaluate(async () => {
    const s = await fetch("/api/state").then((r) => r.json());
    return s.tickets?.find((t) => /Stadler/i.test(t.personaName))?.id;
  });
  if (stadler) {
    await page.goto(`${BASE}/app/inbox/${stadler}`, { waitUntil: "domcontentloaded" });
    await sleep(5000);
    await page.goto(`${BASE}/app/traces/${stadler}`, { waitUntil: "domcontentloaded" });
    await sleep(4000);
  }

  // Calendar, metrics, optional inject
  await page.goto(`${BASE}/app/calendar`, { waitUntil: "domcontentloaded" });
  await sleep(4000);
  await page.goto(`${BASE}/app/metrics`, { waitUntil: "domcontentloaded" });
  await sleep(4000);
  await page.goto(`${BASE}/app`, { waitUntil: "domcontentloaded" });
  await sleep(2000);
  const injectBtn = page.getByRole("button", { name: /Inject edge case/i });
  if (await injectBtn.isVisible().catch(() => false)) {
    await injectBtn.click();
    await sleep(1500);
    const gas = page.getByText(/Gas smell/i).first();
    if (await gas.isVisible().catch(() => false)) {
      await gas.click();
      await sleep(800);
      const confirm = page.getByRole("button", { name: /Inject this case/i });
      if (await confirm.isVisible().catch(() => false)) {
        await confirm.click();
        await sleep(4000);
      }
    } else {
      await page.keyboard.press("Escape");
    }
  }
  await page.goto(`${BASE}/app`, { waitUntil: "domcontentloaded" });

  if (process.env.DEMO_SCREENSHOTS) {
    await sleep(1500);
    const dash = path.join(OUT_DIR, OUT_NAME === "demo" ? "dashboard.png" : "dashboard-llm.png");
    const insp = path.join(OUT_DIR, OUT_NAME === "demo" ? "inspector.png" : "inspector-llm.png");
    await page.setViewportSize({ width: WIDTH, height: HEIGHT });
    await page.screenshot({ path: dash, fullPage: false });
    const snap = await state();
    const inspectId =
      (snap.tickets || []).find((t) => /Stadler/i.test(t.personaName || ""))?.id ||
      (snap.tickets || []).find((t) => t.id)?.id;
    if (inspectId) {
      await page.goto(`${BASE}/app/inbox/${inspectId}`, { waitUntil: "domcontentloaded" });
      await sleep(1500);
      await page.screenshot({ path: insp, fullPage: false });
    }
    // Also refresh the canonical dashboard/inspector names when recording LLM mode
    if (OUT_NAME !== "demo") {
      fs.copyFileSync(dash, path.join(OUT_DIR, "dashboard.png"));
      if (fs.existsSync(insp)) fs.copyFileSync(insp, path.join(OUT_DIR, "inspector.png"));
    }
    console.log("Wrote screenshots", dash, fs.existsSync(insp) ? insp : "");
  }

  // Hold until ~180s of footage
  const elapsed = Date.now() - started;
  if (elapsed < 170000) await sleep(170000 - elapsed);
  await sleep(4000);

  const video = page.video();
  await context.close();
  await browser.close();
  const webmSrc = video ? await video.path() : null;
  if (!webmSrc || !fs.existsSync(webmSrc)) throw new Error("Playwright did not write a video");

  const webmDest = path.join(OUT_DIR, `${OUT_NAME}.webm`);
  const mp4Dest = path.join(OUT_DIR, `${OUT_NAME}.mp4`);
  fs.copyFileSync(webmSrc, webmDest);
  const ff = spawnSync(
    "ffmpeg",
    ["-y", "-i", webmDest, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4Dest],
    { stdio: "inherit" },
  );
  if (ff.status !== 0) {
    console.warn("ffmpeg failed; webm is still at", webmDest);
  }
  fs.rmSync(tmp, { recursive: true, force: true });
  console.log("Wrote", webmDest, fs.existsSync(mp4Dest) ? mp4Dest : "(no mp4)");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
