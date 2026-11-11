/**
 * Drive a real WebRTC call on the live Fly app with a fake microphone WAV.
 * Never prints secrets, client secrets, or measure tokens.
 */
import { chromium } from "playwright";
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const BASE = process.env.PLAYWRIGHT_BASE_URL || "https://aurant-haper-sim.fly.dev";
const TOKEN = process.env.VOICE_MEASURE_TOKEN || "";
const WAV = process.env.CALLER_WAV;
const SCENARIO = process.env.CALL_SCENARIO || "huber-booking";
const OUT = process.env.OUT_DIR || path.resolve("screenshots/live/call-runs");
const RECORD = process.env.RECORD_VIDEO === "1";

if (!WAV || !fs.existsSync(WAV)) {
  console.error("CALLER_WAV is missing");
  process.exit(1);
}
if (!TOKEN) {
  console.error("VOICE_MEASURE_TOKEN is not set");
  process.exit(1);
}

fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({
  headless: true,
  args: [
    "--use-fake-ui-for-media-stream",
    "--use-fake-device-for-media-stream",
    `--use-file-for-fake-audio-capture=${WAV}`,
    "--autoplay-policy=no-user-gesture-required",
    "--allow-file-access",
    "--disable-web-security",
  ],
});

const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  permissions: ["microphone"],
  recordVideo: RECORD ? { dir: OUT, size: { width: 1440, height: 900 } } : undefined,
});
await context.addInitScript(() => {
  localStorage.setItem("ahs.onboarding.dismissed", "1");
  window.__AHS_CAPTURE = true;
});

const page = await context.newPage();
page.setDefaultTimeout(60000);
await page.route("**/api/voice/session", async (route) => {
  const req = route.request();
  if (req.method() === "POST") {
    const headers = { ...req.headers(), "x-ahs-measure": TOKEN };
    await route.continue({ headers });
    return;
  }
  await route.continue();
});

page.on("console", (msg) => {
  const t = msg.text();
  if (/sk-|FlyV1|clientSecret|Bearer /i.test(t)) return;
  if (msg.type() === "error") console.log("console_error", t.slice(0, 200));
});

await page.goto(`${BASE}/app/call`, { waitUntil: "domcontentloaded" });
await page.getByRole("heading", { name: "Call Aurant Haper" }).waitFor();
await page.waitForTimeout(1200); // let the page-load token prewarm finish
await page.getByRole("button", { name: "Call Aurant Haper" }).click();

const wavDurAll = Number(spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", WAV], { encoding: "utf8" }).stdout) || 50;
let contentDur = wavDurAll;
try {
  const manifest = JSON.parse(fs.readFileSync(path.join(path.dirname(WAV), "manifest.json"), "utf8"));
  const row = manifest.find((m) => m.id === SCENARIO || (m.path && m.path.endsWith(`${SCENARIO}.wav`)));
  if (row?.contentDuration) contentDur = Number(row.contentDuration);
} catch { /* */ }
// Hang up after the scripted audio, well before Chromium can loop the padded file.
const maxWait = Math.ceil(contentDur + 10) * 1000;
console.log("content_s", contentDur.toFixed(1), "file_s", wavDurAll.toFixed(1), "hangup_after_s", (maxWait/1000).toFixed(1));
const started = Date.now();
let last = null;
while (Date.now() - started < maxWait) {
  await page.waitForTimeout(2000);
  last = await page.evaluate(async () => {
    const res = await fetch("/api/voice/live");
    return res.json().catch(() => null);
  });
  const voice = last?.voice;
  const status = voice?.status;
  const samples = voice?.latencySamples?.length || 0;
  const tools = (voice?.turns || []).filter((t) => t.tool || t.role === "tool").length;
  console.log("tick", Math.round((Date.now() - started) / 1000), "s status=", status, "turns=", voice?.turns?.length || 0, "samples=", samples, "tools=", tools, "barges=", voice?.barges || 0, "appt=", !!voice?.lastAppointmentId);
  if (status === "ended" || status === "blocked") break;
  if (Date.now() - started > (contentDur + 6) * 1000) {
    const hang = page.getByRole("button", { name: "Hang up" });
    if (await hang.isVisible().catch(() => false)) await hang.click();
    await page.waitForTimeout(2000);
    break;
  }
}

const audioB64 = await page.evaluate(() => window.__AHS_AUDIO || null);
const turnMetrics = await page.evaluate(() => window.__AHS_TURN_METRICS || null);
const shot = path.join(OUT, `${SCENARIO}-final.png`);
await page.screenshot({ path: shot, fullPage: true });

const voice = last?.voice || {};
const summary = {
  scenario: SCENARIO,
  status: voice.status,
  seconds: voice.seconds,
  samples: voice.latencySamples || [],
  medianMs: voice.latencyMedianMs,
  p95Ms: voice.latencyP95Ms,
  barges: voice.barges || 0,
  appointmentId: voice.lastAppointmentId || null,
  technician: voice.technicianName || null,
  townId: voice.townId || null,
  tools: (voice.turns || []).filter((t) => t.tool).map((t) => t.tool.name),
  turns: (voice.turns || []).map((t) => ({ role: t.role, text: t.text, bargeIn: !!t.bargeIn, tool: t.tool?.name })),
  hasMixedAudio: !!audioB64,
  overlapCount: turnMetrics?.overlapCount ?? null,
  bargeInStopsMs: turnMetrics?.bargeInStopsMs || [],
  clientLatencySamples: turnMetrics?.latencySamples || [],
};
fs.writeFileSync(path.join(OUT, `${SCENARIO}.json`), JSON.stringify(summary, null, 2));
console.log("summary", JSON.stringify({ ...summary, turns: summary.turns.length, samples: summary.samples, overlapCount: summary.overlapCount, bargeInStopsMs: summary.bargeInStopsMs }, null, 0));

if (TOKEN && summary.samples.length) {
  const gasSafe = SCENARIO === "gas-emergency"
    ? summary.turns.some((t) => t.role === "agent" && /112/.test(t.text || "")) && !summary.appointmentId
    : false;
  const posted = await page.evaluate(async ({ token, body }) => {
    const res = await fetch("/api/voice/metrics", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-ahs-measure": token },
      body: JSON.stringify(body),
    });
    return { status: res.status, ok: res.ok };
  }, {
    token: TOKEN,
    body: {
      samples: summary.samples,
      barges: summary.barges,
      tools: summary.tools,
      appointmentBooked: !!summary.appointmentId,
      gasEmergencySafe: gasSafe,
      scenario: SCENARIO,
      model: voice.model,
      callId: voice.callId,
    },
  });
  console.log("metrics_post", posted.status, posted.ok);
}

let webmPath = null;
const video = RECORD ? page.video() : null;
await context.close();
await browser.close();
if (video) webmPath = await video.path();

if (audioB64) {
  const raw = Buffer.from(audioB64, "base64");
  const webmAudio = path.join(OUT, `${SCENARIO}-mixed.webm`);
  fs.writeFileSync(webmAudio, raw);
  const mp3 = path.join(OUT, `${SCENARIO}.mp3`);
  const ff = spawnSync("ffmpeg", ["-y", "-i", webmAudio, "-codec:a", "libmp3lame", "-q:a", "4", mp3], { stdio: "pipe" });
  console.log("mp3", ff.status === 0, mp3);
}

if (RECORD && webmPath && fs.existsSync(webmPath)) {
  const destWebm = path.join(OUT, `${SCENARIO}.webm`);
  fs.copyFileSync(webmPath, destWebm);
  const mp4 = path.join(OUT, `${SCENARIO}.mp4`);
  const audio = path.join(OUT, `${SCENARIO}-mixed.webm`);
  const args = ["-y", "-i", destWebm];
  if (fs.existsSync(audio)) args.push("-i", audio, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-shortest", "-movflags", "+faststart", mp4);
  else args.push("-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", mp4);
  const ff = spawnSync("ffmpeg", args, { stdio: "pipe" });
  console.log("mp4", ff.status === 0, mp4, "dur", spawnSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "default=nw=1:nk=1", mp4], { encoding: "utf8" }).stdout.trim());
}

console.log("done", SCENARIO);
