// The Kannur map: real roads, coast, rivers and places from OpenStreetMap
// (built by scripts/build-kannur-map.mjs), drawn as pixel art. World units are
// metres east and south of the map's top-left corner.

export type Place = {
  id: string;
  name: string;
  x: number;
  y: number;
  blurb: string;
  stop?: number;
};
export type MapData = {
  attribution: string;
  size: [number, number];
  land: number[];
  islands: number[][];
  lakes: number[][];
  rivers: number[][];
  railways: number[][];
  nodes: number[];
  edges: [number, number, number, number, number[]][];
  places: Place[];
  // Real bus stops: [road junction, name ("" when OpenStreetMap has none)].
  busStops: [number, string][];
};

// Metres per screen pixel, and the size of one cached map tile.
export const SCALE = 3;
const TILE = 128;

const PALETTE = {
  sea: [36, 64, 99],
  foam: [74, 112, 150],
  water: [52, 98, 136],
  land: [78, 110, 58],
  grass: [92, 126, 66],
  palm: [40, 70, 38],
  palmTop: [120, 158, 78],
  sand: [214, 190, 132],
  road: [182, 166, 138],
  roadEdge: [96, 86, 74],
  trunk: [226, 184, 108],
  rail: [52, 44, 52],
} as const;
type Colour = keyof typeof PALETTE;
const order = Object.keys(PALETTE) as Colour[];
const rgb = (c: Colour) => `rgb(${PALETTE[c].join(",")})`;
const WALKABLE = new Set<Colour>([
  "land",
  "grass",
  "palm",
  "palmTop",
  "sand",
  "road",
  "roadEdge",
  "trunk",
  "rail",
]);

function path(points: number[], close: boolean) {
  const p = new Path2D();
  p.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) p.lineTo(points[i], points[i + 1]);
  if (close) p.closePath();
  return p;
}

// Cheap, repeatable noise so trees and waves stay put between frames.
const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export class World {
  data: MapData;
  private land: Path2D;
  private shore: Path2D;
  private islands: Path2D[];
  private lakes: Path2D[];
  private rivers: Path2D[];
  private rails: Path2D[];
  private roads: Path2D[][];
  private tiles = new Map<
    string,
    { canvas: HTMLCanvasElement; kind: Uint8Array }
  >();
  private links: Map<number, { to: number; len: number; line: number[] }[]>;
  stops: Map<number, string>;

  constructor(data: MapData) {
    this.data = data;
    this.land = path(data.land, true);
    // The beach: the sea-facing edge of the land, drawn as a sandy band.
    const coast = data.land.slice(0, -8);
    this.shore = path(coast, false);
    this.islands = data.islands.map((r) => path(r, true));
    this.lakes = data.lakes
      .filter((r) => r.length >= 6)
      .map((r) => path(r, true));
    this.rivers = data.rivers.map((r) => path(r, false));
    this.rails = data.railways.map((r) => path(r, false));
    this.roads = [[], [], [], []];
    this.links = new Map();
    this.stops = new Map(data.busStops);
    for (const [a, b, cls, len, line] of data.edges) {
      this.roads[cls].push(path(line, false));
      const back: number[] = [];
      for (let i = line.length - 2; i >= 0; i -= 2)
        back.push(line[i], line[i + 1]);
      if (!this.links.has(a)) this.links.set(a, []);
      if (!this.links.has(b)) this.links.set(b, []);
      this.links.get(a)!.push({ to: b, len, line });
      this.links.get(b)!.push({ to: a, len, line: back });
    }
  }

  node(n: number) {
    return { x: this.data.nodes[n * 2], y: this.data.nodes[n * 2 + 1] };
  }

  // Shortest drive between two junctions along the real roads (Dijkstra).
  route(from: number, to: number) {
    const dist = new Map<number, number>([[from, 0]]);
    const prev = new Map<number, { from: number; line: number[] }>();
    const open = new Set([from]);
    while (open.size) {
      let here = -1;
      let best = Infinity;
      for (const n of open) {
        const d = dist.get(n)!;
        if (d < best) {
          best = d;
          here = n;
        }
      }
      open.delete(here);
      if (here === to) break;
      for (const { to: next, len, line } of this.links.get(here) ?? []) {
        const d = best + len;
        if (d < (dist.get(next) ?? Infinity)) {
          dist.set(next, d);
          prev.set(next, { from: here, line });
          open.add(next);
        }
      }
    }
    const legs: { line: number[]; end: number }[] = [];
    for (let n = to; n !== from;) {
      const step = prev.get(n);
      if (!step) return null;
      legs.unshift({ line: step.line, end: n });
      n = step.from;
    }
    // The points to drive through, and how far along each bus stop falls.
    const points: { x: number; y: number }[] = [];
    const halts: { at: number; name: string }[] = [];
    let along = 0;
    for (const { line, end } of legs) {
      for (let i = 0; i < line.length; i += 2) {
        const p = { x: line[i], y: line[i + 1] };
        const last = points.at(-1);
        if (last) along += Math.hypot(p.x - last.x, p.y - last.y);
        points.push(p);
      }
      const name = this.stops.get(end);
      if (name !== undefined && end !== to) halts.push({ at: along, name });
    }
    return { points, halts, length: dist.get(to) ?? 0 };
  }

  private tile(tx: number, ty: number) {
    const key = tx + "," + ty;
    const cached = this.tiles.get(key);
    if (cached) return cached;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = TILE;
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.fillStyle = rgb("sea");
    ctx.fillRect(0, 0, TILE, TILE);
    ctx.setTransform(1 / SCALE, 0, 0, 1 / SCALE, -tx * TILE, -ty * TILE);
    ctx.lineCap = ctx.lineJoin = "round";
    ctx.fillStyle = rgb("land");
    ctx.fill(this.land);
    this.islands.forEach((p) => ctx.fill(p));
    ctx.strokeStyle = rgb("sand");
    ctx.lineWidth = 40;
    ctx.stroke(this.shore);
    ctx.fillStyle = rgb("water");
    this.lakes.forEach((p) => ctx.fill(p));
    ctx.strokeStyle = rgb("water");
    ctx.lineWidth = 14;
    this.rivers.forEach((p) => ctx.stroke(p));
    ctx.strokeStyle = rgb("rail");
    ctx.lineWidth = 6;
    this.rails.forEach((p) => ctx.stroke(p));
    const widths = [20, 17, 14, 11];
    for (let cls = 3; cls >= 0; cls--) {
      ctx.strokeStyle = rgb("roadEdge");
      ctx.lineWidth = widths[cls] + 6;
      this.roads[cls].forEach((p) => ctx.stroke(p));
    }
    for (let cls = 3; cls >= 0; cls--) {
      ctx.strokeStyle = rgb(cls === 0 ? "trunk" : "road");
      ctx.lineWidth = widths[cls];
      this.roads[cls].forEach((p) => ctx.stroke(p));
    }
    ctx.setTransform(1, 0, 0, 1, 0, 0);

    // Snap every pixel to the palette so edges stay crisp, then plant palms
    // and sprinkle the water.
    const image = ctx.getImageData(0, 0, TILE, TILE);
    const px = image.data;
    const kind = new Uint8Array(TILE * TILE);
    for (let i = 0; i < kind.length; i++) {
      let pick = 0;
      let best = Infinity;
      for (let c = 0; c < order.length; c++) {
        const [r, g, b] = PALETTE[order[c]];
        const d =
          (px[i * 4] - r) ** 2 +
          (px[i * 4 + 1] - g) ** 2 +
          (px[i * 4 + 2] - b) ** 2;
        if (d < best) {
          best = d;
          pick = c;
        }
      }
      kind[i] = pick;
    }
    const at = (x: number, y: number) =>
      x >= 0 && y >= 0 && x < TILE && y < TILE
        ? order[kind[y * TILE + x]]
        : null;
    const paint = (x: number, y: number, c: Colour) => {
      if (x >= 0 && y >= 0 && x < TILE && y < TILE)
        kind[y * TILE + x] = order.indexOf(c);
    };
    for (let y = 0; y < TILE; y++)
      for (let x = 0; x < TILE; x++) {
        const wx = tx * TILE + x;
        const wy = ty * TILE + y;
        const here = at(x, y);
        const n = hash(wx, wy);
        if (here === "land") {
          if (n < 0.007 && at(x, y + 1) === "land" && at(x + 1, y) === "land") {
            // A coconut palm: dark trunk shadow under a bright crown.
            paint(x, y + 1, "palm");
            paint(x + 1, y + 1, "palm");
            paint(x, y, "palmTop");
            paint(x - 1, y, "palmTop");
            paint(x + 1, y, "palmTop");
            paint(x, y - 1, "palmTop");
          } else if (n > 0.985) paint(x, y, "grass");
        } else if ((here === "sea" || here === "water") && n < 0.012)
          paint(x, y, "foam");
      }
    for (let i = 0; i < kind.length; i++) {
      const [r, g, b] = PALETTE[order[kind[i]]];
      px[i * 4] = r;
      px[i * 4 + 1] = g;
      px[i * 4 + 2] = b;
      px[i * 4 + 3] = 255;
    }
    ctx.putImageData(image, 0, 0);
    const entry = { canvas, kind };
    this.tiles.set(key, entry);
    return entry;
  }

  // Land, sand, roads and bridges can be walked on; the sea and rivers cannot.
  walkable(x: number, y: number) {
    const sx = Math.floor(x / SCALE);
    const sy = Math.floor(y / SCALE);
    if (x < 0 || y < 0 || x > this.data.size[0] || y > this.data.size[1])
      return false;
    const { kind } = this.tile(Math.floor(sx / TILE), Math.floor(sy / TILE));
    const local =
      (((sy % TILE) + TILE) % TILE) * TILE + (((sx % TILE) + TILE) % TILE);
    return WALKABLE.has(order[kind[local]]);
  }

  // Draws the map so that world point (cx, cy) sits in the middle of the view.
  draw(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
    const { width, height } = ctx.canvas;
    const left = Math.round(cx / SCALE - width / 2);
    const top = Math.round(cy / SCALE - height / 2);
    for (let ty = Math.floor(top / TILE); ty * TILE < top + height; ty++)
      for (let tx = Math.floor(left / TILE); tx * TILE < left + width; tx++)
        ctx.drawImage(
          this.tile(tx, ty).canvas,
          tx * TILE - left,
          ty * TILE - top,
        );
    return { left, top };
  }

  // A whole-district overview for the minimap.
  overview(size: number) {
    const canvas = document.createElement("canvas");
    const k = size / Math.max(...this.data.size);
    canvas.width = Math.round(this.data.size[0] * k);
    canvas.height = Math.round(this.data.size[1] * k);
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = rgb("sea");
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(k, 0, 0, k, 0, 0);
    ctx.fillStyle = rgb("land");
    ctx.fill(this.land);
    this.islands.forEach((p) => ctx.fill(p));
    ctx.fillStyle = rgb("water");
    this.lakes.forEach((p) => ctx.fill(p));
    ctx.strokeStyle = rgb("trunk");
    ctx.lineWidth = 1 / k;
    this.roads[0].forEach((p) => ctx.stroke(p));
    this.roads[1].forEach((p) => ctx.stroke(p));
    return { canvas, k };
  }
}

export async function loadWorld() {
  const res = await fetch("/kannur/map.json");
  return new World((await res.json()) as MapData);
}
