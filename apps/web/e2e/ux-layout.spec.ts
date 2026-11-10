import { test, expect, type Page } from "@playwright/test";

const FOOTER = "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.";

const routes = [
  "/",
  "/install",
  "/how-it-works",
  "/legal/imprint",
  "/legal/privacy",
  "/legal/disclaimer",
  "/app",
  "/app/feed",
  "/app/inbox",
  "/app/calendar",
  "/app/crm",
  "/app/staff",
  "/app/scenarios",
  "/app/simulation",
  "/app/metrics",
  "/app/settings",
  "/app/settings/company",
  "/app/settings/llm",
  "/app/settings/agents",
  "/app/settings/appearance",
  "/world",
  "/world/leistungen",
  "/world/leistungen/beratung-waermepumpe",
  "/world/notdienst",
  "/world/ueber-uns",
  "/world/kontakt",
  "/world/impressum",
  "/world/datenschutz",
];

const widths = [1440, 1024, 768, 390];

export async function collectLayoutIssues(page: Page) {
  return page.evaluate(() => {
    const issues: { kind: string; detail: string; path?: string }[] = [];
    const vw = window.innerWidth;

    function isVisible(el: Element) {
      const s = getComputedStyle(el);
      if (s.display === "none" || s.visibility === "hidden" || Number(s.opacity) === 0) return false;
      const r = (el as HTMLElement).getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    }

    function textWraps(el: Element) {
      const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode as Text;
        if (!node.textContent || !node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const tops: number[] = [];
        for (const r of [...range.getClientRects()]) {
          if (r.width <= 1 || r.height <= 1) continue;
          if (!tops.some((t) => Math.abs(t - r.top) < 2)) tops.push(r.top);
        }
        // A label plus a count badge is two text nodes on one row, not a wrap.
        if (tops.length > 1) return true;
      }
      return false;
    }

    function labelOf(el: Element) {
      return ((el as HTMLElement).innerText || el.getAttribute("aria-label") || "").replace(/\s+/g, " ").trim().slice(0, 120);
    }

    const controls = document.querySelectorAll(
      "button, a[class*='inline-flex'], [role='button'], [role='tab'], header a, header button, nav a, nav button",
    );
    for (const el of controls) {
      if (!isVisible(el)) continue;
      const r = (el as HTMLElement).getBoundingClientRect();
      // Skip tall stacked mobile tab items (icon above label is intentional).
      const style = getComputedStyle(el);
      if (style.flexDirection === "column") continue;
      // Skip long prose / footer links
      if (r.height > 64) continue;
      const text = labelOf(el);
      if (!text) continue;
      if (textWraps(el)) {
        issues.push({ kind: "text-wrap", detail: `${text} (${Math.round(r.width)}×${Math.round(r.height)})` });
      }
    }

    const overflow = document.documentElement.scrollWidth - window.innerWidth;
    if (overflow > 2) issues.push({ kind: "page-overflow-x", detail: `+${overflow}px at ${vw}` });

    const footerNodes = [...document.querySelectorAll("footer, p, div")].filter((el) =>
      (el as HTMLElement).innerText?.includes("Fiktives Unternehmen"),
    );
    if (!footerNodes.length) issues.push({ kind: "missing-footer", detail: "legal sentence not found" });
    else {
      const el = footerNodes[footerNodes.length - 1] as HTMLElement;
      const s = getComputedStyle(el);
      if (s.textOverflow === "ellipsis" || el.classList.contains("truncate") || /(?:^| )truncate(?: |$)/.test(el.className)) {
        if (el.scrollWidth > el.clientWidth + 2) issues.push({ kind: "footer-truncated", detail: el.innerText.slice(0, 80) });
      }
      if (el.clientHeight > 0 && el.scrollHeight > el.clientHeight + 3) {
        issues.push({ kind: "footer-clipped", detail: `h=${el.clientHeight} scroll=${el.scrollHeight}` });
      }
    }

    for (const table of document.querySelectorAll("table")) {
      if (!isVisible(table)) continue;
      const r = table.getBoundingClientRect();
      if (r.width > vw + 2) {
        let node: HTMLElement | null = table.parentElement;
        let scrolls = false;
        while (node && node !== document.body) {
          const s = getComputedStyle(node);
          if (s.overflowX === "auto" || s.overflowX === "scroll") {
            scrolls = true;
            break;
          }
          node = node.parentElement;
        }
        if (!scrolls) issues.push({ kind: "table-overflow", detail: `table ${Math.round(r.width)}px at ${vw}` });
      }
    }

    if (vw <= 430) {
      const theme = document.querySelector("[data-theme='world']");
      if (theme) {
        const btn = document.querySelector("header button[aria-label], header button");
        if (!btn || !isVisible(btn)) issues.push({ kind: "missing-mobile-nav", detail: "world" });
      }
      const app = document.querySelector("[data-theme='operator-dark'] header");
      if (app && location.pathname.startsWith("/app")) {
        const btn = document.querySelector("header button[aria-label='Open navigation']");
        if (!btn) issues.push({ kind: "missing-mobile-nav", detail: "console" });
      }
      for (const el of document.querySelectorAll("header button, header a, header select, nav button, nav a")) {
        if (!isVisible(el)) continue;
        const r = (el as HTMLElement).getBoundingClientRect();
        if (r.height < 36) continue; // skip tiny text links
        if (r.height < 44 && r.width < 120) {
          issues.push({ kind: "tap-target", detail: `${labelOf(el) || el.tagName} ${Math.round(r.width)}×${Math.round(r.height)}` });
        }
      }
    }

    for (const el of document.querySelectorAll("[role='dialog']")) {
      if (!isVisible(el)) continue;
      const r = (el as HTMLElement).getBoundingClientRect();
      if (r.width > vw + 1) issues.push({ kind: "dialog-overflow", detail: `${Math.round(r.width)} > ${vw}` });
    }

    return issues;
  });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    try {
      localStorage.setItem("ahs.onboarding.dismissed", "1");
    } catch {}
  });
});

for (const width of widths) {
  test(`layout stays on one line and in bounds at ${width}px`, async ({ page }) => {
    const height = width <= 390 ? 844 : 900;
    await page.setViewportSize({ width, height });
    const failures: string[] = [];
    for (const path of routes) {
      const res = await page.goto(path, { waitUntil: "domcontentloaded" });
      if (!res || !res.ok()) {
        failures.push(`${path} HTTP ${res?.status()}`);
        continue;
      }
      await expect(page.getByText(FOOTER).first()).toBeVisible();
      await page.waitForTimeout(150);
      const issues = await collectLayoutIssues(page);
      for (const issue of issues) {
        failures.push(`${path} @${width} ${issue.kind}: ${issue.detail}`);
      }
    }
    expect(failures, failures.join("\n")).toEqual([]);
  });
}

test("focus ring is visible on header play control", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/app", { waitUntil: "domcontentloaded" });
  const play = page.locator("header").getByRole("button", { name: /Play|Pause/ }).first();
  await play.focus();
  const outline = await play.evaluate((el) => getComputedStyle(el).outlineStyle);
  expect(outline).not.toBe("none");
});
