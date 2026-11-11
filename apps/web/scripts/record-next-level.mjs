/**
 * Record ~30–45s at 1440×900: attack mode, shareable trace, agent switcher.
 * Expects the app at BASE_URL (default http://127.0.0.1:3000).
 */
import { chromium } from "playwright";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const OUT_DIR = path.join(ROOT, "screenshots/live");
const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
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

async function waitForTickets(n, timeoutMs = 20000) {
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
  const tmp = path.join(OUT_DIR, "next-level-raw");
  fs.rmSync(tmp, { recursive: true, force: true });
  fs.mkdirSync(tmp, { recursive: true });

  await post("reset", { seed: 20261116, scenarios: "demo" });
  await post("play").catch(() => {});
  await waitForTickets(3, 15000);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: WIDTH, height: HEIGHT },
    recordVideo: { dir: tmp, size: { width: WIDTH, height: HEIGHT } },
    deviceScaleFactor: 1,
  });
  await context.addInitScript(() => {
    localStorage.setItem("ahs.onboarding.dismissed", "1");
  });
  const page = await context.newPage();
  page.setDefaultTimeout(40000);
  const started = Date.now();

  // Attack mode + live run
  await page.goto(`${BASE}/app/attack`, { waitUntil: "domcontentloaded" });
  await sleep(1200);
  const injection = page.getByRole("button", { name: "Prompt injection" });
  if (await injection.isVisible().catch(() => false)) await injection.click();
  await sleep(800);
  await page.getByRole("button", { name: "Run the attack" }).click();
  await page.getByRole("heading", { name: "Result" }).waitFor({ timeout: 35000 }).catch(() => {});
  await sleep(2000);
  await page.mouse.wheel(0, 500);
  await sleep(1800);

  const openTrace = page.getByRole("link", { name: /Open shareable trace/i });
  if (await openTrace.isVisible().catch(() => false)) {
    await openTrace.click();
    await sleep(3500);
    await page.mouse.wheel(0, 400);
    await sleep(1500);
  } else {
    const snap = await state();
    const id = (snap.tickets || []).find((t) => t.trace?.length)?.id || (snap.tickets || [])[0]?.id;
    if (id) {
      await page.goto(`${BASE}/app/traces/${id}`, { waitUntil: "domcontentloaded" });
      await sleep(3500);
    }
  }

  // Agent switcher on the dashboard
  await page.goto(`${BASE}/app`, { waitUntil: "domcontentloaded" });
  await sleep(1600);
  for (const name of [/Lead/i, /Support/i, /Back office/i, /All agents/i]) {
    const tab = page.getByRole("tab", { name });
    if (await tab.first().isVisible().catch(() => false)) {
      await tab.first().click();
      await sleep(1100);
    }
  }

  const elapsed = Date.now() - started;
  if (elapsed < 32000) await sleep(32000 - elapsed);
  if (elapsed > 45000) {
    // already over; close now
  } else if (elapsed < 38000) {
    await sleep(Math.min(4000, 42000 - elapsed));
  }

  const video = page.video();
  await context.close();
  await browser.close();
  const webmSrc = video ? await video.path() : null;
  if (!webmSrc || !fs.existsSync(webmSrc)) throw new Error("Playwright did not write a video");

  const webmDest = path.join(OUT_DIR, "next-level.webm");
  const mp4Dest = path.join(OUT_DIR, "next-level.mp4");
  fs.copyFileSync(webmSrc, webmDest);
  const ff = spawnSync(
    "ffmpeg",
    ["-y", "-i", webmDest, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4Dest],
    { stdio: "inherit" },
  );
  if (ff.status !== 0) console.warn("ffmpeg failed; webm is still at", webmDest);
  fs.rmSync(tmp, { recursive: true, force: true });
  const dur = spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", mp4Dest], {
    encoding: "utf8",
  });
  console.log("Wrote", webmDest, fs.existsSync(mp4Dest) ? mp4Dest : "(no mp4)", "duration_s", (dur.stdout || "").trim(), "elapsed_ms", Date.now() - started);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
