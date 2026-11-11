import { test, expect } from "@playwright/test";

const routes = [
  ["/", "Prove the agent can survive"],
  ["/install", "Have the agent proven"],
  ["/how-it-works", "How the week is simulated"],
  ["/legal/imprint", "Imprint"],
  ["/legal/privacy", "Privacy"],
  ["/legal/disclaimer", "Disclaimer"],
  ["/app", "Dashboard"],
  ["/app/feed", "Live feed"],
  ["/app/inbox", "Inbox"],
  ["/app/crm", "Customers"],
  ["/app/staff", "Staff"],
  ["/app/calendar", "Appointments"],
  ["/app/scenarios", "Scenario library"],
  ["/app/simulation", "Simulation controls"],
  ["/app/metrics", "Metrics and assumptions"],
  ["/app/attack", "Attack mode"],
  ["/app/call", "Call Aurant Haper"],
  ["/app/release", "Run a release check"],
  ["/app/control", "The platform behind the agents"],
  ["/app/journey", "One customer, four channels"],
  ["/app/settings", "Settings"],
  ["/app/settings/company", "Company"],
  ["/app/settings/llm", "LLM provider"],
  ["/app/settings/agents", "Agents"],
  ["/app/settings/appearance", "Appearance"],
  ["/world", "Heizung & Sanitär"],
  ["/world/faq", "Häufige Fragen"],
  ["/world/leistungen", "Leistungen"],
  ["/world/leistungen/beratung-waermepumpe", "Wärmepumpen-Beratung"],
  ["/world/notdienst", "Notdienst für Bestandskunden"],
  ["/world/ueber-uns", "Ein fiktiver Meisterbetrieb"],
  ["/world/kontakt", "Kontakt"],
  ["/world/impressum", "Impressum"],
  ["/world/datenschutz", "Datenschutz"],
];

const disclaimer = "Fiktives Unternehmen. Alle Daten simuliert. Ähnlichkeiten mit realen Firmen sind zufällig.";

for (const [path, text] of routes) {
  test(`GET ${path} shows expected copy`, async ({ page }) => {
    const res = await page.goto(path, { waitUntil: "domcontentloaded" });
    expect(res?.ok(), `${path} status`).toBeTruthy();
    await expect(page.getByText(text).first()).toBeVisible();
    await expect(page.getByText(disclaimer).first()).toBeVisible();
  });
}

test("unknown route is a 404", async ({ page }) => {
  const res = await page.goto("/this-is-not-a-route");
  expect(res?.status()).toBe(404);
  await expect(page.getByText("This page is not in the simulator.")).toBeVisible();
});

test("redirects", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/app/);
});
