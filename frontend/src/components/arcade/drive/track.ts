const width = 320;
const height = 160;
const horizon = 52;

export const trafficLanes = [1, 0, 2, 0, 1, 2, 1, 2, 0];

// Each character is one pixel of the rear of a sports car: a rear wing,
// wide tail lights, a number plate and twin exhausts.
const sprite = [
  " ssssssssssssssssssssss ",
  "   o   hhhhhhhhhh   o   ",
  "   o  hwwwwwwwwwwh  o   ",
  "     hwwlwwwwwwwwwh     ",
  "    hbwwwlwwwwwwwwbh    ",
  "   hbbbbbbbbbbbbbbbbh   ",
  "  hbbbbbbbbbbbbbbbbbbh  ",
  " oRRRrbbbbbbbbbbbbrRRRo ",
  " oRRRrbbbppppppbbbrRRRo ",
  " oBBBBBBBppppppBBBBBBBo ",
  " oBBBBBBBBBBBBBBBBBBBBo ",
  "  ttte  oooooooo  ettt  ",
  "  ttt              ttt  ",
];
const half = sprite[0].length / 2;
// Scaled so the wider sprite stands as tall on the road as the old one.
const fit = 20 / sprite[0].length;

const paints = [
  { b: "#5f86b4", B: "#3c5a80", h: "#b4cde6" },
  { b: "#e4ddcc", B: "#a9a08e", h: "#fffaf0" },
  { b: "#5f9a6a", B: "#3c6646", h: "#a9d6b0" },
  { b: "#8d6cb0", B: "#5d4580", h: "#c7b2e0" },
];
const player = { b: "#d9472f", B: "#962d20", h: "#ff9c6e" };

function drawCar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  paint: { b: string; B: string; h: string },
  flame = 0,
) {
  const palette: Record<string, string> = {
    ...paint,
    s: "#262130",
    o: "#1a1622",
    w: "#20202f",
    l: "#6c6f8c",
    r: "#ff6a3d",
    R: "#ffb27a",
    p: "#f3e6c4",
    e: "#8a8794",
    t: "#0e0f1a",
  };
  scale *= fit;
  const cell = (col: number, row: number, color: string) => {
    const left = Math.round(x + (col - half) * scale);
    const top = Math.round(y + (row - sprite.length) * scale);
    ctx.fillStyle = color;
    ctx.fillRect(
      left,
      top,
      Math.max(1, Math.round(x + (col + 1 - half) * scale) - left),
      Math.max(1, Math.round(y + (row + 1 - sprite.length) * scale) - top),
    );
  };
  for (let row = 0; row < sprite.length; row++)
    for (let col = 0; col < sprite[row].length; col++) {
      const color = palette[sprite[row][col]];
      if (color) cell(col, row, color);
    }
  // Nitro: blue flames licking back from both exhausts.
  if (flame > 0)
    for (const col of [4, 5, 18, 19])
      for (let row = 0; row < flame; row++)
        cell(
          col,
          sprite.length - 1 + row,
          row < 1 ? "#ffffff" : row < flame - 1 ? "#7fd8ff" : "#3f7dff",
        );
}

export function paintRoad(
  canvas: HTMLCanvasElement,
  lane: number,
  traffic: number,
  approach: number,
  travel: number,
  car = 0,
  boost = false,
) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const rect = (color: string, x: number, y: number, w: number, h: number) => {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

  rect("#16192b", 0, 0, width, height);
  rect("#322737", 0, 26, width, 26);
  rect("#573643", 0, 37, width, 15);
  rect("#9b524a", 0, 46, width, 6);
  for (let i = 0; i < 42; i++) {
    rect(
      i % 3 === 0 ? "#f5d4a9" : "#90808b",
      (i * 73 + i * i + 11) % width,
      (i * 13 + 3) % 35,
      1,
      1,
    );
  }
  // A low striped sun sits behind the desert skyline.
  for (let y = -17; y <= 17; y++) {
    if (y > 2 && y % 4 === 0) continue;
    const radius = Math.floor(Math.sqrt(17 * 17 - y * y));
    rect(y < 0 ? "#f8c780" : "#e89057", 214 - radius, 35 + y, radius * 2, 1);
  }
  for (let x = 0; x < width; x += 2) {
    const peak = Math.floor(8 + 5 * Math.sin(x / 16) + 3 * Math.sin(x / 7));
    rect("#513744", x, horizon - peak, 2, peak);
    const ridge = Math.floor(4 + 4 * Math.cos(x / 24) + 2 * Math.sin(x / 5));
    if (ridge > 0) rect("#302837", x, horizon - ridge, 2, ridge);
  }

  for (let y = horizon; y < height; y++) {
    const depth = (y - horizon) / (height - horizon);
    const edge = 8 + 149 * depth;
    const stripe = Math.sin(8 / (depth + 0.065) + travel);
    rect(stripe > 0 ? "#5d3940" : "#57373d", 0, y, width, 1);
    rect(
      stripe > 0 ? "#e5b48c" : "#a65b48",
      width / 2 - edge - 3 * depth,
      y,
      2 * edge + 6 * depth,
      1,
    );
    rect("#292737", width / 2 - edge, y, 2 * edge, 1);
    if (stripe > 0.1) {
      for (const sign of [-1, 1]) {
        rect(
          "#cfaa87",
          width / 2 + (sign * edge) / 3,
          y,
          Math.max(1, 2.4 * depth),
          1,
        );
      }
    }
  }
  // Roadside reflectors give the shoulders a sense of speed.
  for (let i = 0; i < 5; i++) {
    const distance = ((i / 5 + travel / 100) % 1) ** 2;
    const y = horizon + distance * (height - horizon);
    for (const direction of [-1, 1]) {
      const x = width / 2 + direction * (11 + distance * 179);
      rect("#292434", x, y - 10 * distance, 1 + 2 * distance, 2 + 9 * distance);
      rect("#f8c381", x, y - 10 * distance, 1 + 2 * distance, 1 + 2 * distance);
    }
  }
  if (boost) {
    // Speed streaks rushing past at the edges of the view.
    for (let i = 0; i < 14; i++) {
      const seed = (i * 97 + Math.floor(travel * 6) * 31) % 160;
      const side = i % 2 ? 1 : -1;
      const x = width / 2 + side * (60 + ((i * 53) % 100));
      rect("#fff1d455", x, horizon + 8 + (seed % 90), 1, 10 + (i % 3) * 6);
    }
  }
  const carInLane = (carLane: number, progress: number, mine: boolean) => {
    const depth = progress * progress;
    const x = width / 2 + ((carLane - 1) * (8 + 149 * depth) * 2) / 3;
    const y = horizon + depth * (height - horizon);
    drawCar(
      ctx,
      x,
      y,
      0.21 + depth * 1.77,
      mine ? player : paints[car % paints.length],
      mine && boost ? 4 + (Math.floor(travel * 9) % 2) : 0,
    );
  };
  if (approach < 0.94) carInLane(traffic, approach, false);
  carInLane(lane, 0.94, true);
  if (approach >= 0.94) carInLane(traffic, approach, false);
}
