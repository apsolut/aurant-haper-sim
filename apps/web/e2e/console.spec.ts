import { test, expect } from "@playwright/test";

const routes = ["/", "/how-it-works", "/install", "/app", "/app/inbox", "/app/feed", "/app/attack", "/app/call", "/app/release", "/app/control", "/app/journey", "/world", "/world/faq"];

function isBenign(text: string) {
  return /Download the React DevTools|favicon|hydration from a server component/i.test(text);
}

for (const path of routes) {
  test(`no console errors on ${path}`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(`pageerror: ${err.message}`));
    page.on("console", (msg) => {
      if (msg.type() === "error" && !isBenign(msg.text())) errors.push(`console: ${msg.text()}`);
    });
    page.on("requestfailed", (req) => {
      const url = req.url();
      if (url.includes("/_next/static") || url.includes("/_next/data")) {
        errors.push(`asset failed: ${url} ${req.failure()?.errorText}`);
      }
    });
    const res = await page.goto(path, { waitUntil: "networkidle" });
    expect(res?.ok(), `${path} status`).toBeTruthy();
    await page.waitForTimeout(300);
    expect(errors, errors.join("\n")).toEqual([]);
  });
}
