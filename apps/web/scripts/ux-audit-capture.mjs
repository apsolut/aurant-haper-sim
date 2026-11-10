import { chromium } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, "../../..");
const baseURL = process.env.PLAYWRIGHT_BASE_URL || "http://127.0.0.1:3000";
const outDir = process.env.UX_AUDIT_OUT || path.join(root, "screenshots/ux-audit/before");
const widths = [1440, 1280, 1024, 768, 390];
const FOOTER = "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.";

const routes = [
  { path: "/", slug: "landing" },
  { path: "/install", slug: "install" },
  { path: "/how-it-works", slug: "how-it-works" },
  { path: "/legal/imprint", slug: "legal-imprint" },
  { path: "/legal/privacy", slug: "legal-privacy" },
  { path: "/legal/disclaimer", slug: "legal-disclaimer" },
  { path: "/app", slug: "app-dashboard" },
  { path: "/app/feed", slug: "app-feed" },
  { path: "/app/inbox", slug: "app-inbox" },
  { path: "/app/calendar", slug: "app-calendar" },
  { path: "/app/crm", slug: "app-crm" },
  { path: "/app/crm/cus-001", slug: "app-crm-detail" },
  { path: "/app/staff", slug: "app-staff" },
  { path: "/app/staff/emp-001", slug: "app-staff-detail" },
  { path: "/app/scenarios", slug: "app-scenarios" },
  { path: "/app/simulation", slug: "app-simulation" },
  { path: "/app/metrics", slug: "app-metrics" },
  { path: "/app/settings", slug: "app-settings" },
  { path: "/app/settings/company", slug: "app-settings-company" },
  { path: "/app/settings/llm", slug: "app-settings-llm" },
  { path: "/app/settings/agents", slug: "app-settings-agents" },
  { path: "/app/settings/appearance", slug: "app-settings-appearance" },
  { path: "/world", slug: "world-home" },
  { path: "/world/leistungen", slug: "world-leistungen" },
  { path: "/world/leistungen/beratung-waermepumpe", slug: "world-leistung-waermepumpe" },
  { path: "/world/notdienst", slug: "world-notdienst" },
  { path: "/world/ueber-uns", slug: "world-ueber-uns" },
  { path: "/world/kontakt", slug: "world-kontakt" },
  { path: "/world/impressum", slug: "world-impressum" },
  { path: "/world/datenschutz", slug: "world-datenschutz" },
  { path: "/this-is-not-a-route", slug: "404" },
];

const auditJs = () => {
  const FOOTER = "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.";
  const findings = [];
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  function lineCount(el) {
    const range = document.createRange();
    range.selectNodeContents(el);
    const rects = [...range.getClientRects()].filter((r) => r.width > 1 && r.height > 1);
    const tops = [];
    for (const r of rects) {
      if (!tops.some((t) => Math.abs(t - r.top) < 3)) tops.push(r.top);
    }
    return tops.length;
  }

  function textOf(el) {
    return (el.innerText || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 160);
  }

  function isVisible(el) {
    const s = getComputedStyle(el);
    if (s.display === "none" || s.visibility === "hidden" || s.opacity === "0") return false;
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  const chromeSel = [
    "button",
    "a[class*='inline-flex']",
    "[role='button']",
    "[role='tab']",
    "nav a",
    "nav button",
    "header a",
    "header button",
    "[class*='rounded-full']",
  ].join(",");

  const seen = new Set();
  for (const el of document.querySelectorAll(chromeSel)) {
    if (!isVisible(el)) continue;
    if (seen.has(el)) continue;
    seen.add(el);
    const tag = el.tagName.toLowerCase();
    const role = el.getAttribute("role") || tag;
    const label = textOf(el);
    if (!label) continue;
    // skip large nav columns / prose links
    const r = el.getBoundingClientRect();
    const isControl =
      tag === "button" ||
      el.getAttribute("role") === "button" ||
      el.getAttribute("role") === "tab" ||
      el.className.toString().includes("inline-flex") ||
      (el.closest("header, nav, [role='tablist'], aside") && r.height <= 56 && label.length < 80);
    if (!isControl) continue;

    const lines = lineCount(el);
    const style = getComputedStyle(el);
    const lh = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2;
    const padded = r.height - (parseFloat(style.paddingTop) || 0) - (parseFloat(style.paddingBottom) || 0);
    const wrapped =
      lines > 1 &&
      // ignore stacked icon+label mobile tab items (column flex)
      !(style.flexDirection === "column" && el.querySelector("svg") && lines <= 2);
    if (wrapped || (padded + 1 < lh * 1.8 && el.scrollHeight > el.clientHeight + 2)) {
      findings.push({
        kind: "text-wrap",
        label,
        lines,
        height: Math.round(r.height),
        width: Math.round(r.width),
        tag: role,
      });
    }
  }

  const docOverflow = document.documentElement.scrollWidth - window.innerWidth;
  if (docOverflow > 2) {
    findings.push({ kind: "page-overflow-x", extra: docOverflow, vw });
  }

  for (const el of document.querySelectorAll("body *")) {
    if (!isVisible(el)) continue;
    const s = getComputedStyle(el);
    if (s.overflowX === "visible" || s.overflow === "visible") {
      if (el.scrollWidth > el.clientWidth + 4) {
        const r = el.getBoundingClientRect();
        if (r.width > 40 && el.scrollWidth - el.clientWidth > 8) {
          // only report if it causes page-level issues or is a tight control
        }
      }
    }
  }

  // Sticky/legal footer
  const footerHits = [...document.querySelectorAll("footer, p, div")].filter((el) =>
    (el.innerText || "").includes("Fiktives Unternehmen"),
  );
  if (footerHits.length === 0) {
    findings.push({ kind: "missing-footer" });
  } else {
    const el = footerHits[footerHits.length - 1];
    const s = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    const text = (el.innerText || "").replace(/\s+/g, " ").trim();
    if (s.textOverflow === "ellipsis" || el.className.toString().includes("truncate")) {
      findings.push({ kind: "footer-truncated", text: text.slice(0, 80), width: Math.round(r.width), height: Math.round(r.height) });
    }
    if (r.height > 0 && el.scrollHeight > el.clientHeight + 2) {
      findings.push({ kind: "footer-clipped", height: Math.round(r.height), scrollHeight: el.scrollHeight, text: text.slice(0, 80) });
    }
    if (r.height > 0 && r.height <= 36 && lineCount(el) > 1) {
      findings.push({ kind: "footer-clipped", height: Math.round(r.height), lines: lineCount(el) });
    }
    // overflow hidden on fixed height footer
    if (parseFloat(s.height) <= 36 && (s.overflow === "hidden" || s.overflowY === "hidden") && vw <= 768) {
      findings.push({ kind: "footer-fixed-height", height: s.height, vw });
    }
  }

  // tables without a scroll container
  for (const table of document.querySelectorAll("table")) {
    if (!isVisible(table)) continue;
    const r = table.getBoundingClientRect();
    if (r.width > vw + 2) {
      const parent = table.parentElement;
      const ps = parent ? getComputedStyle(parent) : null;
      const scrolls = ps && (ps.overflowX === "auto" || ps.overflowX === "scroll");
      if (!scrolls) findings.push({ kind: "table-overflow", width: Math.round(r.width), vw });
    }
  }

  // tap targets on mobile
  if (vw <= 768) {
    const targets = document.querySelectorAll("button, a, [role='button'], input, select, textarea");
    const reported = new Set();
    for (const el of targets) {
      if (!isVisible(el)) continue;
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      // skip text links in prose
      const inProse = el.closest("article, main p, dd, footer ul, .prose");
      const isChrome =
        el.tagName === "BUTTON" ||
        el.tagName === "INPUT" ||
        el.tagName === "SELECT" ||
        el.closest("header, nav, aside") ||
        el.getAttribute("role") === "button" ||
        el.className.toString().includes("inline-flex");
      if (!isChrome) continue;
      if (r.height < 44 || (r.width < 44 && textOf(el).length <= 3)) {
        const label = textOf(el) || el.getAttribute("aria-label") || el.tagName;
        if (reported.has(label + Math.round(r.height))) continue;
        reported.add(label + Math.round(r.height));
        findings.push({ kind: "tap-target", label: String(label).slice(0, 80), width: Math.round(r.width), height: Math.round(r.height) });
      }
    }
  }

  // overlapping header controls
  const header = document.querySelector("header");
  if (header) {
    const kids = [...header.querySelectorAll("button, a, select, span")].filter(isVisible);
    for (let i = 0; i < kids.length; i++) {
      const a = kids[i].getBoundingClientRect();
      for (let j = i + 1; j < kids.length; j++) {
        if (kids[i].contains(kids[j]) || kids[j].contains(kids[i])) continue;
        const b = kids[j].getBoundingClientRect();
        const overlap = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) *
          Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
        if (overlap > 20 && a.width > 8 && b.width > 8) {
          findings.push({
            kind: "overlap",
            a: textOf(kids[i]).slice(0, 60),
            b: textOf(kids[j]).slice(0, 60),
            overlap: Math.round(overlap),
          });
          break;
        }
      }
    }
  }

  // dialog wider than viewport
  for (const el of document.querySelectorAll("[role='dialog']")) {
    if (!isVisible(el)) continue;
    const r = el.getBoundingClientRect();
    if (r.width > vw - 16) findings.push({ kind: "dialog-overflow", width: Math.round(r.width), vw });
  }

  // world mobile: no menu button and no visible nav
  if (document.documentElement.querySelector("[data-theme='world']") && vw < 768) {
    const headerNav = document.querySelector("header nav");
    const menuBtn = document.querySelector("header button, header [aria-label]");
    const navVisible = headerNav && isVisible(headerNav);
    if (!navVisible && !menuBtn) {
      findings.push({ kind: "missing-mobile-nav", surface: "world" });
    }
  }

  return { findings, vw, vh, footerPresent: footerHits.length > 0, title: document.title, path: location.pathname };
};

async function auditPage(page) {
  return page.evaluate(auditJs);
}

async function shot(page, file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const scrollH = await page.evaluate(() => document.documentElement.scrollHeight);
  if (scrollH > 6000) {
    await page.screenshot({ path: file, fullPage: false, timeout: 60_000 });
  } else {
    await page.screenshot({ path: file, fullPage: true, timeout: 60_000 });
  }
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const browser = await chromium.launch({ headless: true, args: ["--no-sandbox", "--hide-scrollbars"] });
  const all = [];

  for (const width of widths) {
    const height = width <= 390 ? 844 : 900;
    const context = await browser.newContext({
      viewport: { width, height },
      deviceScaleFactor: width <= 390 ? 2 : 1,
      reducedMotion: "reduce",
    });
    const page = await context.newPage();
    await page.addInitScript(() => {
      try {
        localStorage.setItem("ahs.onboarding.dismissed", "1");
      } catch {}
    });

    for (const route of routes) {
      try {
        const res = await page.goto(baseURL + route.path, { waitUntil: "domcontentloaded", timeout: 60_000 });
        await page.waitForTimeout(200);
        const file = path.join(outDir, String(width), `${route.slug}.png`);
        await shot(page, file);
        const result = await auditPage(page);
        result.route = route.path;
        result.slug = route.slug;
        result.status = res?.status() ?? 0;
        result.file = path.relative(root, file);
        all.push(result);
      } catch (err) {
        console.error("FAIL", width, route.path, err.message);
        all.push({ route: route.path, slug: route.slug, vw: width, findings: [{ kind: "capture-error", message: String(err.message) }] });
      }
    }

    // Special states at 1440 and 390
    if (width === 1440 || width === 390 || width === 1024) {
      await page.goto(baseURL + "/app", { waitUntil: "networkidle" });
      await page.waitForTimeout(200);

      // reset dialog
      const resetBtn = page.getByRole("button", { name: /Reset seed/i });
      if (await resetBtn.count()) {
        await resetBtn.first().click();
        await page.waitForTimeout(200);
        const file = path.join(outDir, String(width), `app-dashboard-reset-dialog.png`);
        await shot(page, file);
        const result = await auditPage(page);
        result.route = "/app#reset-dialog";
        result.slug = "app-dashboard-reset-dialog";
        result.file = path.relative(root, file);
        all.push(result);
        await page.keyboard.press("Escape");
      }

      // command palette
      await page.keyboard.press(width === 390 ? "Slash" : "Meta+KeyK");
      await page.waitForTimeout(200);
      if (await page.getByPlaceholder(/Jump to/i).count()) {
        const file = path.join(outDir, String(width), `app-dashboard-palette.png`);
        await shot(page, file);
        const result = await auditPage(page);
        result.route = "/app#palette";
        result.slug = "app-dashboard-palette";
        result.file = path.relative(root, file);
        all.push(result);
        await page.keyboard.press("Escape");
      }

      // inject drawer
      const inject = page.getByRole("button", { name: /Inject edge case/i });
      if (await inject.count()) {
        await inject.first().click();
        await page.waitForTimeout(200);
        const file = path.join(outDir, String(width), `app-dashboard-inject.png`);
        await shot(page, file);
        const result = await auditPage(page);
        result.route = "/app#inject";
        result.slug = "app-dashboard-inject";
        result.file = path.relative(root, file);
        all.push(result);
        await page.locator(".fixed.inset-0").last().click({ position: { x: 8, y: 8 }, force: true });
        await page.waitForTimeout(150);
        if (await page.locator(".fixed.inset-0").count()) {
          await page.getByRole("button", { name: /Cancel/i }).click({ force: true }).catch(() => {});
          await page.evaluate(() => document.querySelectorAll(".fixed.inset-0").forEach((el) => el.remove()));
        }
      }

      // hover header play button
      const play = page.locator("header").getByRole("button", { name: /Play|Pause/ });
      if (await play.count()) {
        await play.first().hover({ force: true });
        await page.waitForTimeout(100);
        await page.locator("header").screenshot({ path: path.join(outDir, String(width), `app-header-hover.png`) });
      }

      // focus ring
      await page.locator("header").getByRole("button", { name: /Play|Pause/ }).first().focus();
      await page.locator("header").screenshot({ path: path.join(outDir, String(width), `app-header-focus.png`) });

      if (width === 390) {
        await page.goto(baseURL + "/", { waitUntil: "networkidle" });
        const menu = page.getByRole("button", { name: /Open menu/i });
        if (await menu.count()) {
          await menu.click();
          await page.waitForTimeout(200);
          await shot(page, path.join(outDir, String(width), `landing-mobile-menu.png`));
        }
      }
    }

    await context.close();
  }

  const reportPath = path.join(outDir, "findings.json");
  const summary = {};
  for (const row of all) {
    for (const f of row.findings || []) {
      const key = f.kind;
      summary[key] = (summary[key] || 0) + 1;
    }
  }
  const withFindings = all.filter((r) => r.findings?.length);
  fs.writeFileSync(
    reportPath,
    JSON.stringify({ generatedAt: new Date().toISOString(), baseURL, outDir, summary, count: withFindings.length, results: withFindings }, null, 2),
  );
  console.log("Wrote", reportPath);
  console.log("Summary", JSON.stringify(summary, null, 2));
  console.log("Pages with findings:", withFindings.length, "/", all.length);
  await browser.close();
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
