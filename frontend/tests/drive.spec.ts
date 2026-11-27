import { expect, test } from "@playwright/test";

test("Night Drive handles steering, scoring, power loss, a crash, and a new run", async ({
  page,
}) => {
  const time = new Date("2026-01-01T12:00:00Z");
  await page.clock.install({ time });
  await page.goto("/arcade/drive/");
  await page.clock.pauseAt(new Date(time.getTime() + 60_000));

  const game = page.getByRole("group", { name: "Driving controls" });
  const status = game.getByRole("status");
  await game.getByRole("button", { name: "Start drive" }).click();
  await page.keyboard.press("ArrowRight");
  await page.clock.runFor(2_520);
  await expect(game.getByLabel("Cars passed: 1")).toBeVisible();
  const speed = Number(await game.locator("b").nth(1).textContent());
  expect(speed).toBeGreaterThan(80);

  // Nitro spends a charge and makes the car much faster for a moment.
  const tank = game.getByRole("meter", { name: "Nitro" });
  await expect(tank).toHaveAttribute("aria-valuenow", "3");
  await page.keyboard.press("ArrowUp");
  await page.clock.runFor(80);
  await expect(tank).toHaveAttribute("aria-valuenow", "2");
  expect(Number(await game.locator("b").nth(1).textContent())).toBeGreaterThan(
    speed * 1.5,
  );
  await page.keyboard.press("ArrowLeft");

  await page.evaluate(() => {
    document.documentElement.dataset.power = "off";
  });
  await expect(status).toHaveText("Paused");
  await page.clock.runFor(6_000);
  await expect(game.getByLabel("Cars passed: 1")).toBeVisible();
  await page.evaluate(() => {
    document.documentElement.dataset.power = "on";
  });
  await game.getByRole("button", { name: "Resume" }).click();

  // The second car approaches in the left lane.
  const left = game.getByRole("button", { name: "Steer left" });
  await left.click();
  await left.click();
  await page.clock.runFor(2_520);
  await expect(status).toHaveText("Crash!");
  await game.getByRole("button", { name: "Try again" }).click();
  await expect(status).toHaveText("On the road");
  await expect(game.getByLabel("Cars passed: 0")).toBeVisible();
});
