import { test, expect } from "@playwright/test";
import { gotoScreen } from "./helpers";

test.use({ timezoneId: "Asia/Kolkata" });

test("the room light and audio follow the local clock and keep the mute setting", async ({
  page,
}) => {
  await page.clock.install({ time: new Date("2026-11-27T17:59:30+05:30") });
  await gotoScreen(page);
  const room = page.locator("html");
  const audio = page.locator("audio");
  await expect(room).toHaveAttribute("data-light", "day");
  await expect(audio).toHaveAttribute("src", "/audio/afternoon.mp3");
  const sound = page.locator(".sound");
  await sound.click();
  await expect
    .poll(() => audio.evaluate((el) => !(el as HTMLAudioElement).paused))
    .toBe(true);
  await page.clock.fastForward(61_000);
  await expect(room).toHaveAttribute("data-light", "night");
  await expect(audio).toHaveAttribute("src", "/audio/night.mp3");
  await expect
    .poll(() => audio.evaluate((el) => !(el as HTMLAudioElement).paused))
    .toBe(true);
  await sound.click();
  await page.clock.fastForward(1000);
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await page.reload();
  await expect(audio).toHaveAttribute("src", "/audio/night.mp3");
  await page
    .getByRole("button", { name: "Move closer to the TV" })
    .dispatchEvent("click");
  await page
    .getByRole("navigation", { name: "Desktop shortcuts" })
    .getByRole("link", { name: "About me" })
    .click();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await page.clock.fastForward(12 * 60 * 60 * 1000);
  await expect(room).toHaveAttribute("data-light", "day");
  await expect(audio).toHaveAttribute("src", "/audio/afternoon.mp3");
  expect(await audio.evaluate((el) => (el as HTMLAudioElement).paused)).toBe(
    true,
  );
});
