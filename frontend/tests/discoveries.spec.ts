import { test, expect } from "@playwright/test";
import { getPortfolio } from "../src/lib/api/portfolio";

test("the hidden disk, screensaver and clock respond without a menu", async ({
  page,
}) => {
  await page.goto("/");
  const clock = page.getByRole("button", { name: "Show seconds" });
  await clock.click();
  await expect(clock).toHaveText(/^\d\d:\d\d:\d\d$/);
  await clock.click();
  await expect(clock).toHaveText(/^\d\d:\d\d$/);
  const trigger = page.getByRole("button", { name: "Start screensaver" });
  await trigger.dblclick();
  await expect(page.getByRole("button", { name: "Wake desktop" })).toHaveText(
    "MM",
  );
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "Zoom out" }).click();
  await page.getByRole("button", { name: "Read project disk" }).click();
  const projects = getPortfolio().projects;
  await expect(page.locator(".detail-window h1")).toHaveText(projects[0].title);
  await page.getByRole("button", { name: "Zoom out" }).click();
  await page.getByRole("button", { name: "Read project disk" }).click();
  await expect(page.locator(".detail-window h1")).toHaveText(projects[1].title);
});

for (const width of [1440, 390]) {
  test(
    "holding a camera control adjusts continuous zoom at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.goto("/");
      await expect(page.locator("html")).toHaveAttribute(
        "data-camera",
        "close",
      );
      const trigger = page.getByRole("button", {
        name: width === 390 ? "View room" : "Zoom out",
        exact: true,
      });
      const box = (await trigger.boundingBox())!;
      await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await page.mouse.down();
      const slider = page.getByRole("slider", { name: /Zoom/ });
      await expect(slider).toBeVisible();
      await page.mouse.up();
      await expect(slider).toHaveValue("100");
      await slider.focus();
      await page.keyboard.press("Home");
      const far = (await page.locator(".room-art").boundingBox())!.width;
      await page.keyboard.press("End");
      const near = (await page.locator(".room-art").boundingBox())!.width;
      expect(near).toBeGreaterThan(far);
      await slider.press("Home");
    for (let step = 0; step < 4; step++) await slider.press("PageUp");
      await expect(page.locator(".room-art")).toHaveCount(1);
      expect(
        (await page.locator(".room-art").boundingBox())!.width,
      ).toBeCloseTo(far + (near - far) * 0.4, 0);
      await page.getByRole("button", { name: "Done", exact: true }).click();
      await expect(slider).toHaveCount(0);
      await expect(page.locator("html")).toHaveAttribute(
        "data-camera",
        "manual",
      );
      await page
        .getByRole("button", {
          name: width === 390 ? "Back to room" : "Zoom out",
          exact: true,
        })
        .click();
      await expect(page.locator("html")).toHaveAttribute("data-camera", "room");
    },
  );
}
