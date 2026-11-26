import { expect, test } from "@playwright/test";
import {
  advance,
  cells,
  HEIGHT,
  landing,
  newGame,
} from "../src/components/arcade/blocks/game";

test("pieces rotate, stay inside the walls and clear full rows on landing", () => {
  let game = advance(newGame("I", "O"), "rotate", "Z");
  for (let i = 0; i < 10; i++) game = advance(game, "left", "Z");
  expect(cells(game.piece).map(({ x }) => x)).toEqual([0, 0, 0, 0]);
  for (const row of game.board.slice(-4)) row.fill("T", 1);
  expect(landing(game).y).toBe(HEIGHT - 4);
  const cleared = advance(game, "drop", "Z");
  expect(cleared.lines).toBe(4);
  expect(cleared.score).toBe(800 + (HEIGHT - 4) * 2);
  expect(cleared.board.flat().every((cell) => cell === null)).toBe(true);
  expect(cleared.piece.kind).toBe("O");
  expect(cleared.next).toBe("Z");
});

test("pieces stack until the spawn is blocked", () => {
  let game = newGame("O", "O");
  for (let count = 0; count < HEIGHT / 2; count++) {
    expect(game.over).toBe(false);
    game = advance(game, "drop", "O");
  }
  expect(game.over).toBe(true);
  expect(advance(game, "down", "I")).toBe(game);
});

test("Falling Blocks responds to buttons and keys and freezes when the TV is off", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/arcade/blocks/");
  await page.getByRole("button", { name: "Start game", exact: true }).click();
  const piece = page.locator("[data-piece]");
  const x = Number(await piece.getAttribute("data-x"));
  await page.keyboard.press("ArrowLeft");
  await expect(piece).toHaveAttribute("data-x", String(x - 1));
  await page.getByRole("button", { name: "Move right", exact: true }).click();
  await expect(piece).toHaveAttribute("data-x", String(x));
  await page.keyboard.press("Space");
  const score = page.locator("dt", { hasText: /^Score$/ }).locator("+ dd");
  await expect(score).not.toHaveText("00000");
  await page.evaluate(() => {
    document.documentElement.dataset.power = "off";
  });
  const y = await piece.getAttribute("data-y");
  await page.clock.runFor(2000);
  await expect(piece).toHaveAttribute("data-y", y!);
  await page.evaluate(() => {
    document.documentElement.dataset.power = "on";
  });
  await page.keyboard.press("r");
  await expect(score).toHaveText("00000");
});
