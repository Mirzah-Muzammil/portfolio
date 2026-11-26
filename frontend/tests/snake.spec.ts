import { expect, test } from "@playwright/test";
import {
  newGame,
  step,
  tickMs,
  turn,
  type Game,
} from "../src/components/arcade/snake/game";

test("Snake grows, places food in a free cell, and rejects reversals", () => {
  let game = newGame("playing");
  expect(turn(game, "left")).toBe(game);
  const turning = turn(game, "up");
  expect(turn(turning, "left")).toBe(turning);
  expect(step(turning, 0).snake[0]).toEqual({ x: 5, y: 5 });
  for (let tick = 0; tick < 4; tick++) game = step(game, 0);
  expect(game.score).toBe(10);
  expect(game.snake).toHaveLength(4);
  expect(game.food).toEqual({ x: 0, y: 0 });

  const folded: Game = {
    ...game,
    snake: [
      { x: 2, y: 2 },
      { x: 1, y: 2 },
      { x: 1, y: 3 },
      { x: 2, y: 3 },
      { x: 3, y: 3 },
    ],
  };
  expect(step(turn(folded, "down"), 0).phase).toBe("over");
  const shorter = { ...folded, snake: folded.snake.slice(0, -1) };
  expect(step(turn(shorter, "down"), 0).phase).toBe("playing");
});

test("Snake supports keyboard and touch buttons, power-off freeze, and replay", async ({
  page,
}) => {
  await page.goto("/arcade/snake/");
  const game = page.getByRole("region", { name: "Snake game" });
  const start = game.getByRole("button", { name: "Start game" });
  await expect(start).toBeVisible();
  const now = new Date("2030-01-01T00:00:00Z");
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.getTime() + 1000));
  await start.click();
  await page.keyboard.press("ArrowLeft");
  await page.clock.runFor(tickMs * 4);
  await expect(game.getByText("010", { exact: true })).toBeVisible();
  await game.getByRole("button", { name: "Move down" }).click();
  await page.evaluate(() => {
    document.documentElement.dataset.power = "off";
  });
  await page.clock.runFor(tickMs * 20);
  await expect(game.getByRole("status")).toHaveCount(0);
  await page.evaluate(() => {
    document.documentElement.dataset.power = "on";
  });
  await page.clock.runFor(tickMs * 6);
  await expect(game.getByRole("status")).toHaveText("Game over");
  await game.getByRole("button", { name: "Play again" }).click();
  await expect(game.getByText("000", { exact: true })).toBeVisible();
  await expect(game.getByRole("status")).toHaveCount(0);
});
