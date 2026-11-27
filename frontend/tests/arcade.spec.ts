import { test, expect } from "@playwright/test";
import { getArcade } from "../src/lib/api/arcade";

test("the arcade opens all three games and links back to the portfolio", async ({
  page,
}) => {
  await page.goto("/");
  await page
    .getByRole("navigation", { name: "Desktop shortcuts" })
    .getByRole("link", { name: "Arcade" })
    .click();
  const shelf = page.getByRole("navigation", { name: "Choose a game" });
  await expect(shelf.getByRole("heading")).toHaveText(
    getArcade().map((game) => game.title),
  );
  for (const game of getArcade()) {
    await shelf.getByRole("link", { name: new RegExp(game.title) }).click();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      game.title,
    );
    await page.getByRole("link", { name: "All games", exact: true }).click();
  }
  await page.getByRole("link", { name: "View my work", exact: true }).click();
  await expect(page.locator(".project-grid")).toBeVisible();
});
test("phone room view frames the desk and returns to the desktop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator(".wallpaper img")).toHaveCount(0);
  await page.getByRole("button", { name: "View room" }).click();
  const scene = await page.locator(".room-art").boundingBox();
  expect(scene!.width).toBeCloseTo(390 * 1.48, 0);
  expect(scene!.y).toBeGreaterThan(0);
  await expect(page.locator(".wall-photo")).toHaveCount(2);
  for (const photo of await page.locator(".wall-photo").all())
    await expect(photo).toBeInViewport();
  const flicker = await page
    .locator(".glass")
    .evaluate((glass) => getComputedStyle(glass, "::before").display);
  expect(flicker).toBe("none");
  const back = page.getByRole("button", { name: "Back to screen" });
  const control = (await back.boundingBox())!;
  expect(control.height).toBeLessThan(50);
  expect(control.y).toBeGreaterThan(scene!.y + scene!.height * 0.9);
  await back.click();
  await expect(
    page.getByRole("navigation", { name: "Desktop shortcuts" }),
  ).toBeVisible();
});
