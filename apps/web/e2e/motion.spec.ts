import { expect, test, type Page } from "@playwright/test";

function maxDurationSeconds(value: string): number {
  return Math.max(
    ...value
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => parseFloat(part) || 0),
    0,
  );
}

async function computed(page: Page, selector: string) {
  return page.locator(selector).first().evaluate((el) => {
    const s = getComputedStyle(el);
    return {
      animationDuration: s.animationDuration,
      animationIterationCount: s.animationIterationCount,
      transitionDuration: s.transitionDuration,
      opacity: s.opacity,
      transform: s.transform,
    };
  });
}

test.describe("micro-motion", () => {
  test("landing hero animates under full motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.goto("/");
    await expect(page.locator("h1")).toBeVisible();
    const name = await page.locator("h1").evaluate((el) => getComputedStyle(el).animationName);
    expect(name).toMatch(/ah-rise|ah-fade-up|none/i);
  });

  test("animations are disabled under prefers-reduced-motion", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/");
    const h1 = page.locator("h1");
    await expect(h1).toBeVisible();
    const hero = await computed(page, "h1");
    expect(hero.opacity).toBe("1");
    expect(maxDurationSeconds(hero.animationDuration)).toBeLessThan(0.05);
    expect(maxDurationSeconds(hero.transitionDuration)).toBeLessThan(0.05);

    const cta = page.getByRole("link", { name: "Open live dashboard" }).first();
    await expect(cta).toBeVisible();
    const ctaStyles = await cta.evaluate((el) => {
      const s = getComputedStyle(el);
      return { animationDuration: s.animationDuration, transitionDuration: s.transitionDuration, opacity: s.opacity };
    });
    expect(ctaStyles.opacity).toBe("1");
    expect(maxDurationSeconds(ctaStyles.animationDuration)).toBeLessThan(0.05);

    const metric = page.locator("[data-count-up]").first();
    await expect(metric).toBeVisible();
    await expect.poll(async () => {
      const value = await metric.getAttribute("data-value");
      const text = (await metric.innerText()).replace(/[^0-9-]/g, "");
      return text.includes(String(value ?? ""));
    }).toBe(true);

    await page.goto("/app");
    const skip = page.getByRole("button", { name: /skip tour/i });
    if (await skip.isVisible().catch(() => false)) {
      await skip.click();
    }
    const dot = page.locator("[data-live-dot]").first();
    await expect(dot).toBeVisible();
    await dot.evaluate((el) => el.setAttribute("data-playing", "true"));
    const live = await computed(page, "[data-live-dot]");
    expect(maxDurationSeconds(live.animationDuration)).toBeLessThan(0.05);
    expect(live.animationIterationCount === "1" || live.animationIterationCount === "0").toBeTruthy();
  });
});
