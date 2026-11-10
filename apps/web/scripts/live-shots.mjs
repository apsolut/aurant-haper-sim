import { chromium } from "playwright";
import fs from "node:fs";

const base = "https://aurant-haper-sim.fly.dev";
const out = "/workspace/aurant-haper/screenshots/live";
fs.mkdirSync(out, { recursive: true });
const footer = "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.";

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.setDefaultTimeout(45000);

async function shot(path, file, waitFor) {
  const res = await page.goto(base + path, { waitUntil: "networkidle" });
  if (waitFor) await page.waitForSelector(waitFor, { timeout: 30000 });
  else await page.waitForTimeout(1500);
  const text = await page.locator("body").innerText();
  const hasFooter = text.includes(footer);
  await page.screenshot({ path: `${out}/${file}`, fullPage: true });
  console.log(`${path} status=${res?.status()} footer=${hasFooter} file=${file}`);
  return hasFooter;
}

const a = await shot("/", "landing-1440.png", "h1");
const b = await shot("/app", "dashboard-1440.png", "h1");
// extra checks at 1440 without saving required names
const c = await shot("/app/inbox", "inbox-1440.png", "h1");
const d = await shot("/world", "world-1440.png", "body");

// SSE: wait for clock text to change on dashboard
await page.goto(base + "/app", { waitUntil: "networkidle" });
await page.waitForSelector("h1");
const clock = page.locator("text=/CET|CEST|Nov 2026/").first();
let before = "";
try { before = (await clock.textContent()) || ""; } catch {}
// also try header clock
const headerText = await page.locator("body").innerText();
const m = headerText.match(/\d{1,2}:\d{2}/g);
console.log("clock-ish", m?.slice(0, 6), "headerHasPlayingOrClock", /pause|play|CET|11:|08:|14:/i.test(headerText));
await page.waitForTimeout(4000);
const after = await page.locator("body").innerText();
console.log("body grew or clock moved", after !== headerText, "footer still", after.includes(footer));

await browser.close();
console.log("footer_all", a && b && c && d);
