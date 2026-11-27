import { test, expect } from "@playwright/test";
import { getArcade } from "../src/lib/api/arcade";
import { gotoScreen } from "./helpers";

test("the arcade opens all three games and links back to the portfolio", async ({
  page,
}) => {
  await gotoScreen(page);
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
test("phone room view is a light panning view that returns to the desktop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const heavy: string[] = [];
  page.on("request", (req) => {
    if (req.url().endsWith("/crt/workstation.webp")) heavy.push(req.url());
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-camera", "close");
  await expect(page.locator("html")).not.toHaveAttribute("data-scene", "");
  await expect(page.locator(".room-art")).toBeHidden();
  await page.getByRole("button", { name: "View room" }).click();
  const camera = page.getByRole("dialog", {
    name: "Look around the desk",
  });
  await expect(camera).toBeVisible();
  await expect(camera.locator(".phone-pan")).toHaveCSS("overflow-x", "auto");
  await camera.getByRole("button", { name: "View framed portrait" }).click();
  await expect(page.getByRole("img", { name: /portrait/ })).toBeVisible();
  await page.getByRole("button", { name: "Close photo" }).click();
  await camera.getByRole("button", { name: "Back to screen" }).click();
  await expect(camera).toHaveCount(0);
  await expect(
    page.getByRole("navigation", { name: "Desktop shortcuts" }),
  ).toBeVisible();
  expect(heavy).toEqual([]);
});
