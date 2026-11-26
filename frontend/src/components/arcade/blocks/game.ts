export const WIDTH = 10;
export const HEIGHT = 20;

export const shapes = {
  I: ["1111"],
  O: ["11", "11"],
  T: ["010", "111"],
  L: ["001", "111"],
  J: ["100", "111"],
  S: ["011", "110"],
  Z: ["110", "011"],
};
export type Kind = keyof typeof shapes;
export type Move = "left" | "right" | "rotate" | "down" | "drop";
type Cell = Kind | null;
type Piece = { kind: Kind; shape: string[]; x: number; y: number };
export type Game = {
  board: Cell[][];
  piece: Piece;
  next: Kind;
  lines: number;
  score: number;
  over: boolean;
};

const emptyRow = (): Cell[] => Array(WIDTH).fill(null);

function spawn(kind: Kind): Piece {
  const shape = shapes[kind];
  return { kind, shape, x: Math.floor((WIDTH - shape[0].length) / 2), y: 0 };
}

export function newGame(first: Kind, next: Kind): Game {
  return {
    board: Array.from({ length: HEIGHT }, emptyRow),
    piece: spawn(first),
    next,
    lines: 0,
    score: 0,
    over: false,
  };
}

export function cells(piece: Pick<Piece, "shape" | "x" | "y">) {
  return piece.shape.flatMap((row, y) =>
    Array.from(row, (value, x) => ({
      value,
      x: piece.x + x,
      y: piece.y + y,
    })).filter((cell) => cell.value === "1"),
  );
}

function fits(board: Cell[][], piece: Piece) {
  return cells(piece).every(({ x, y }) => board[y]?.[x] === null);
}

export function landing(game: Game) {
  let piece = game.piece;
  while (fits(game.board, { ...piece, y: piece.y + 1 })) {
    piece = { ...piece, y: piece.y + 1 };
  }
  return piece;
}

function lock(game: Game, piece: Piece, next: Kind, bonus: number): Game {
  const board = game.board.map((row) => row.slice());
  for (const { x, y } of cells(piece)) board[y][x] = piece.kind;
  const remaining = board.filter((row) => row.includes(null));
  const cleared = HEIGHT - remaining.length;
  const stacked = [...Array.from({ length: cleared }, emptyRow), ...remaining];
  const arriving = spawn(game.next);
  return {
    board: stacked,
    piece: arriving,
    next,
    lines: game.lines + cleared,
    score: game.score + bonus + [0, 100, 300, 500, 800][cleared],
    over: !fits(stacked, arriving),
  };
}

export function advance(game: Game, move: Move, next: Kind): Game {
  if (game.over) return game;
  const piece = game.piece;
  if (move === "drop") {
    const dropped = landing(game);
    return lock(game, dropped, next, (dropped.y - piece.y) * 2);
  }
  if (move === "rotate") {
    const shape = Array.from(piece.shape[0], (_, column) =>
      piece.shape
        .map((row) => row[column])
        .reverse()
        .join(""),
    );
    for (const shift of [0, -1, 1, -2, 2]) {
      const rotated = { ...piece, shape, x: piece.x + shift };
      if (fits(game.board, rotated)) return { ...game, piece: rotated };
    }
    return game;
  }
  const target = { ...piece };
  if (move === "down") target.y += 1;
  else target.x += move === "left" ? -1 : 1;
  if (fits(game.board, target)) return { ...game, piece: target };
  return move === "down" ? lock(game, piece, next, 0) : game;
}
