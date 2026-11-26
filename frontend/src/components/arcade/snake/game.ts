export const columns = 18;
export const rows = 12;
export const tickMs = 180;

const vectors = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export type Direction = keyof typeof vectors;
type Cell = { x: number; y: number };

export type Game = {
  snake: Cell[];
  food: Cell | null;
  direction: Direction;
  nextDirection: Direction;
  phase: "ready" | "playing" | "over" | "won";
  score: number;
};

export function newGame(phase: "ready" | "playing" = "ready"): Game {
  return {
    snake: [
      { x: 5, y: 6 },
      { x: 4, y: 6 },
      { x: 3, y: 6 },
    ],
    food: { x: 9, y: 6 },
    direction: "right",
    nextDirection: "right",
    phase,
    score: 0,
  };
}

function same(a: Cell, b: Cell) {
  return a.x === b.x && a.y === b.y;
}

export function turn(game: Game, direction: Direction): Game {
  if (game.phase !== "playing" || game.nextDirection !== game.direction)
    return game;
  const current = vectors[game.direction];
  const next = vectors[direction];
  if (current.x + next.x === 0 && current.y + next.y === 0) return game;
  return { ...game, nextDirection: direction };
}

function placeFood(snake: Cell[], random: number) {
  const free: Cell[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      if (!snake.some((cell) => cell.x === x && cell.y === y))
        free.push({ x, y });
    }
  }
  return free[Math.floor(random * free.length)] ?? null;
}

export function step(game: Game, random: number): Game {
  if (game.phase !== "playing") return game;
  const delta = vectors[game.nextDirection];
  const head = { x: game.snake[0].x + delta.x, y: game.snake[0].y + delta.y };
  const eating = game.food !== null && same(game.food, head);
  const body = eating ? game.snake : game.snake.slice(0, -1);
  if (
    head.x < 0 ||
    head.y < 0 ||
    head.x >= columns ||
    head.y >= rows ||
    body.some((cell) => same(cell, head))
  ) {
    return { ...game, phase: "over" };
  }
  const snake = [head, ...body];
  const food = eating ? placeFood(snake, random) : game.food;
  return {
    ...game,
    snake,
    food,
    direction: game.nextDirection,
    phase: food ? "playing" : "won",
    score: game.score + (eating ? 10 : 0),
  };
}
