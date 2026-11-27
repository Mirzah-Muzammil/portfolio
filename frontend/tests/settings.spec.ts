import { test, expect } from "@playwright/test";
import { getTvSettings } from "../src/lib/api/tv-settings";
import { gotoScreen } from "./helpers";

test.use({ timezoneId: "Asia/Kolkata" });

for (const width of [1440, 390]) {
  test(
    "TV settings preview the selected time and restore device time at " + width,
    async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.clock.setFixedTime(new Date("2026-11-27T11:23:00+05:30"));
      await gotoScreen(page);
      await page
        .getByRole("navigation", { name: "Desktop shortcuts" })
        .getByRole("link", { name: "Settings" })
        .click();
      await expect(
        page.getByRole("heading", { name: "TV settings" }),
      ).toBeVisible();
      await expect(page.locator(".app-window legend")).toHaveText([
        "Room time",
        "Picture",
      ]);
      const brightness = page.getByRole("slider", { name: /Brightness/ });
      const lines = page.getByRole("checkbox", { name: "Show scanlines" });
      await expect(brightness).toHaveValue(String(getTvSettings().brightness));
      await expect(lines).toBeChecked();
      await page.getByRole("button", { name: "Night · 22:00" }).click();
      await expect(page.locator("html")).toHaveAttribute("data-light", "night");
      await expect(page.locator("audio")).toHaveAttribute(
        "src",
        "/audio/night.mp3",
      );
      await expect(page.locator("time.clock")).toHaveText("22:00");
      await expect(
        page.getByRole("button", { name: "Preview room" }),
      ).toHaveCount(0);
      await brightness.focus();
      await page.keyboard.press("ArrowLeft");
      await lines.uncheck();
      await page.getByLabel("Manual time").fill("07:45");
      await page.reload();
      await expect(page.locator(".clock")).toHaveText("07:45");
      await expect(page.locator(".screen")).toHaveCSS(
        "filter",
        "brightness(0.95)",
      );
      await expect(page.locator("html")).toHaveAttribute(
        "data-scanlines",
        "off",
      );
      await expect(page.locator("audio")).toHaveAttribute(
        "src",
        "/audio/afternoon.mp3",
      );
      await page.getByRole("button", { name: "Restore defaults" }).click();
      await expect(page.locator(".clock")).toHaveText("11:23");
      await expect(lines).toBeChecked();
      await expect(brightness).toHaveValue("100");
    },
  );
}
