import { test, expect } from "@playwright/test";

test.describe("first-visit welcome tour", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(() => {
      localStorage.removeItem("ahs.onboarding.dismissed");
    });
  });

  test("Next, Back and Skip tour each change something visible", async ({ page }) => {
    await page.goto("/app");
    const dialog = page.getByTestId("welcome-dialog");
    await expect(dialog).toBeVisible();
    await expect(dialog.getByRole("heading", { name: "This clock is the firm." })).toBeVisible();

    await dialog.getByRole("button", { name: "Next" }).click();
    await expect(dialog.getByRole("heading", { name: "These four numbers are the demo." })).toBeVisible();

    await dialog.getByRole("button", { name: "Back" }).click();
    await expect(dialog.getByRole("heading", { name: "This clock is the firm." })).toBeVisible();

    await dialog.getByRole("button", { name: "Skip tour" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByTestId("toast")).toBeVisible();
    await expect(page.getByTestId("toast")).toContainText(/Tour skipped/);
  });

  test("Done closes the tour with a toast", async ({ page }) => {
    await page.goto("/app");
    const dialog = page.getByTestId("welcome-dialog");
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Next" }).click();
    await dialog.getByRole("button", { name: "Next" }).click();
    await expect(dialog.getByRole("heading", { name: "When something odd happens, open it." })).toBeVisible();
    await dialog.getByRole("button", { name: "Done" }).click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByTestId("toast")).toContainText("Tour finished");
  });

  test("the primary welcome action starts the sim or opens the live feed", async ({ page }) => {
    await page.goto("/app");
    const dialog = page.getByTestId("welcome-dialog");
    await expect(dialog).toBeVisible();
    const start = dialog.getByRole("button", { name: "Start the simulation" });
    const openFeed = dialog.getByRole("button", { name: "Open the live feed" });
    if (await start.count()) {
      await start.click();
      await expect(dialog).toHaveCount(0);
      await expect(page.getByTestId("toast")).toContainText(/Simulation playing/);
      await expect(page.getByText("Playing").first()).toBeVisible();
    } else {
      await expect(openFeed).toBeVisible();
      await openFeed.click();
      await expect(page).toHaveURL(/\/app\/feed/);
      await expect(page.getByRole("heading", { name: "Live feed" })).toBeVisible();
      await expect(page.getByTestId("toast")).toContainText(/already running/);
    }
  });
});
