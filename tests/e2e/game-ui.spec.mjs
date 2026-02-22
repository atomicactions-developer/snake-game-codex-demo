import { test, expect } from "@playwright/test";

test("mode selector works and can switch to single then back", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#mode-select")).toBeVisible();
  await expect(page.locator("#game-layout")).toBeHidden();
  await page.getByRole("button", { name: "Start Single" }).click();

  await expect(page.locator("#mode-pill")).toHaveText("Single");
  await expect(page.locator("#pause-btn")).toBeVisible();
  await expect(page.locator("#game-layout")).toBeVisible();

  await page.getByRole("button", { name: "[] Mode select" }).click();
  await expect(page.locator("#mode-select")).toBeVisible();
  await expect(page.locator("#mode-pill")).toHaveText("Mode Select");
  await expect(page.locator("#game-layout")).toBeHidden();
});

test("two-player setup uses nicknames and shows control/color legend", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#mode-two-setup")).toBeHidden();
  await page.locator("#mode-two-btn").click();
  await expect(page.locator("#mode-two-setup")).toBeVisible();
  await page.fill("#p1-name-input", "Alice");
  await page.fill("#p2-name-input", "Bob");
  await page.getByRole("button", { name: "Start 2 Players" }).click();

  await expect(page.locator("#mode-pill")).toHaveText("2 Players");
  await expect(page.locator("#score-p1-name")).toHaveText("Alice");
  await expect(page.locator("#score-p2-name")).toHaveText("Bob");
  await expect(page.locator("#legend-p1-name")).toHaveText("Alice (Arrows)");
  await expect(page.locator("#legend-p2-name")).toHaveText("Bob (WASD)");
  await expect(page.locator("#controls-legend")).toContainText(
    "Alice: Arrows. Bob: WASD."
  );
});

test("single-player boost cycles Active -> Cooldown -> Ready", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Start Single" }).click();

  await page.getByRole("button", { name: ">> Boost" }).click();
  await expect(page.locator("#boost-pill")).toContainText("Boost");
  await expect(page.locator("#boost-pill")).toContainText("Cooldown", {
    timeout: 5000,
  });
  await expect(page.locator("#boost-pill")).toContainText("Ready", {
    timeout: 7000,
  });
});

test("2P can end game and return to mode select with names retained", async ({ page }) => {
  await page.goto("/");
  await page.locator("#mode-two-btn").click();
  await page.fill("#p1-name-input", "Neo");
  await page.fill("#p2-name-input", "Trin");
  await page.getByRole("button", { name: "Start 2 Players" }).click();
  await expect(page.locator("#mode-pill")).toHaveText("2 Players");

  await page.getByRole("button", { name: "[] Mode select" }).click();
  await expect(page.locator("#mode-select")).toBeVisible();
  await page.locator("#mode-two-btn").click();
  await expect(page.locator("#p1-name-input")).toHaveValue("Neo");
  await expect(page.locator("#p2-name-input")).toHaveValue("Trin");
});
