import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";

const base = "http://127.0.0.1:3010";
const out = "/workspace/aurant-haper/screenshots/ux-audit/after";
const shots = [
  { path: "/app", slug: "app-dashboard", widths: [1440, 1024, 768, 390], height: (w) => w<=390?844:900 },
  { path: "/", slug: "landing", widths: [1440, 1024, 768, 390], height: (w) => w<=390?844:900 },
  { path: "/app/inbox", slug: "app-inbox", widths: [1024, 768, 390], height: (w) => w<=390?844:900 },
  { path: "/app/simulation", slug: "app-simulation", widths: [1024, 768], height: () => 900 },
  { path: "/world", slug: "world-home", widths: [1440, 390], height: (w) => w<=390?844:900 },
  { path: "/how-it-works", slug: "how-it-works", widths: [1024], height: () => 900 },
];

const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--hide-scrollbars"] });
for (const shot of shots) {
  for (const width of shot.widths) {
    const height = shot.height(width);
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: width<=390?2:1, reducedMotion: "reduce" });
    const page = await context.newPage();
    await page.addInitScript(() => localStorage.setItem("ahs.onboarding.dismissed", "1"));
    await page.goto(base + shot.path, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(200);
    const ready = page.getByText(/Dashboard|Live feed|Inbox|Simulation|Heizung|Prove the agent|How the week|Loading/).first();
    await ready.waitFor({ timeout: 15000 }).catch(() => {});
    // Wait out the loading state when the app shell has mounted.
    await page.getByText("Loading the instrument…").waitFor({ state: "hidden", timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(300);
    const dir = path.join(out, String(width));
    fs.mkdirSync(dir, { recursive: true });
    await page.screenshot({ path: path.join(dir, `${shot.slug}-viewport.png`), fullPage: false, timeout: 30000 });
    // footer / bottom
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.waitForTimeout(150);
    await page.screenshot({ path: path.join(dir, `${shot.slug}-bottom.png`), fullPage: false, timeout: 30000 });
    if (shot.slug === "app-dashboard" && width === 390) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.getByRole("button", { name: "Open navigation" }).click();
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(dir, "app-mobile-nav.png"), fullPage: false });
      await page.keyboard.press("Escape");
    }
    if (shot.slug === "world-home" && width === 390) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.getByRole("button", { name: /Menü öffnen/ }).click();
      await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(dir, "world-mobile-nav.png"), fullPage: false });
    }
    if (shot.slug === "landing" && width === 1024) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.locator("header").screenshot({ path: path.join(dir, "landing-header.png") });
    }
    if (shot.slug === "app-dashboard" && (width === 1024 || width === 768)) {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.locator("header").screenshot({ path: path.join(dir, "app-header.png") });
    }
    await context.close();
    console.log("ok", width, shot.slug);
  }
}
await browser.close();
console.log("done");
