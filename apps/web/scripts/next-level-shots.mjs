/**
 * 1440 and 390 screenshots of the next-level pages.
 * BASE_URL default http://127.0.0.1:3000
 */
import { chromium } from "playwright";
import fs from "node:fs";

const base = process.env.BASE_URL || "http://127.0.0.1:3000";
const out = "/workspace/aurant-haper/screenshots/live";
fs.mkdirSync(out, { recursive: true });
const footer = "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.";

const pages = [
  { path: "/app", name: "app-dashboard", wait: "h1" },
  { path: "/app?agent=lead-qualifier", name: "app-leads", wait: "h1" },
  { path: "/app?agent=website-support", name: "app-support", wait: "h1" },
  { path: "/app?agent=back-office-inbox", name: "app-back-office", wait: "h1" },
  { path: "/app/attack", name: "attack", wait: "h1" },
  { path: "/install", name: "install", wait: "h1" },
  { path: "/world/faq", name: "world-faq", wait: "h1" },
  { path: "/", name: "landing-next", wait: "h1" },
];

const browser = await chromium.launch({ headless: true });

async function shoot(width, height, suffix) {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 1 });
  await context.addInitScript(() => {
    localStorage.setItem("ahs.onboarding.dismissed", "1");
  });
  const page = await context.newPage();
  page.setDefaultTimeout(45000);

  // Resolve a live trace id once
  let tracePath = null;
  try {
    const snap = await fetch(`${base}/api/state`).then((r) => r.json());
    const id = (snap.tickets || []).find((t) => t.id)?.id;
    if (id) tracePath = `/app/traces/${id}`;
  } catch {}

  const list = [...pages];
  if (tracePath) list.push({ path: tracePath, name: "trace", wait: "h1" });

  for (const item of list) {
    const res = await page.goto(base + item.path, { waitUntil: "domcontentloaded" });
    if (item.wait) await page.waitForSelector(item.wait, { timeout: 20000 }).catch(() => {});
    await page.waitForTimeout(800);
    const text = await page.locator("body").innerText();
    const file = `${item.name}-${suffix}.png`;
    await page.screenshot({ path: `${out}/${file}`, fullPage: true });
    console.log(`${item.path} ${suffix} status=${res?.status()} footer=${text.includes(footer)} file=${file}`);
  }
  await context.close();
}

await shoot(1440, 900, "1440");
await shoot(390, 844, "390");
await browser.close();
