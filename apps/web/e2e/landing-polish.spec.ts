import { test, expect } from "@playwright/test";

test("landing CTAs do not reuse one href under two labels", async ({ page }) => {
  await page.goto("/");
  const ctas = await page.locator("[data-cta='primary'], [data-cta='secondary']").evaluateAll((els) =>
    els.map((el) => {
      const href = el.getAttribute("href") || (el as HTMLElement).dataset.href || "";
      const label = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim();
      const kind = el.getAttribute("data-cta") || "";
      return { href, label, kind };
    }),
  );
  const byHref = new Map<string, Set<string>>();
  for (const c of ctas) {
    if (!c.href) continue;
    const path = c.href.replace(/\/$/, "") || "/";
    if (!byHref.has(path)) byHref.set(path, new Set());
    // Compare the short CTA name, not a product-shot's inner KPI text, when aria-label is set.
    const short = c.label.includes("Open live dashboard") ? "Open live dashboard" : c.label;
    byHref.get(path)!.add(short);
  }
  const clashes = [...byHref.entries()].filter(([, labels]) => labels.size > 1);
  expect(clashes, `Same href, different CTA labels: ${JSON.stringify(clashes)}`).toEqual([]);
  await expect(page.getByRole("link", { name: "Open live dashboard" }).first()).toBeVisible();
  await expect(page.getByRole("button", { name: "Watch the 3-minute demo" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Live dashboard", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open dashboard", exact: true })).toHaveCount(0);
});

test("demo CTA opens a visible video modal", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Watch the 3-minute demo" }).click();
  const dialog = page.getByTestId("demo-dialog");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("video")).toBeVisible();
  await dialog.getByRole("button", { name: "Close" }).click();
  await expect(dialog).toHaveCount(0);
});

test("landing has no inner scrollbars or embedded /app iframe", async ({ page }) => {
  for (const width of [1440, 1280, 1024, 768, 390]) {
    await page.setViewportSize({ width, height: width <= 390 ? 844 : 900 });
    await page.goto("/", { waitUntil: "networkidle" });
    await expect(page.locator("iframe[src*='/app']")).toHaveCount(0);
    const offenders = await page.evaluate(() => {
      return [...document.querySelectorAll("body *")].flatMap((el) => {
        const s = getComputedStyle(el);
        const oy = s.overflowY;
        const ox = s.overflowX;
        const scrollsY = (oy === "auto" || oy === "scroll") && el.scrollHeight > el.clientHeight + 1;
        const scrollsX = (ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 1;
        if (!scrollsY && !scrollsX) return [];
        return [
          {
            tag: el.tagName.toLowerCase(),
            className: (el as HTMLElement).className?.toString?.().slice(0, 80) || "",
            scrollHeight: el.scrollHeight,
            clientHeight: el.clientHeight,
          },
        ];
      });
    });
    expect(offenders, `inner scroll at ${width}px: ${JSON.stringify(offenders)}`).toEqual([]);
  }
});
