// Builds public/kannur/map.json for the Kannur game from OpenStreetMap data.
//   node scripts/build-kannur-map.mjs <dir>
// <dir> holds the Overpass answers (roads, coast, water, rail, riverbanks, busstops .json); any that
// are missing are downloaded. Map data © OpenStreetMap contributors, ODbL.
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

const dir = process.argv[2];
if (!dir) throw new Error("usage: build-kannur-map.mjs <osm-dir>");

const BOX = "11.74,75.26,12.03,75.55";
const S = 11.74, W = 75.26, N = 12.03, E = 75.55;
const QUERIES = {
  roads: `way(${BOX})[highway~"^(trunk|primary|secondary|tertiary|trunk_link|primary_link)$"];out geom;`,
  coast: `way(${BOX})[natural=coastline];out geom;`,
  water: `(way(${BOX})[waterway=river];way(${BOX})[natural=water][name];relation(${BOX})[natural=water][name];);out geom;`,
  rail: `way(${BOX})[railway=rail];out geom;`,
  busstops: `(node(${BOX})[highway=bus_stop];node(${BOX})[public_transport=platform][bus=yes];node(${BOX})[amenity=bus_station];);out;`,
  riverbanks: `(way(${BOX})[natural=water][water~"^(river|lagoon|canal|oxbow)$"];relation(${BOX})[natural=water][water~"^(river|lagoon)$"];way(${BOX})[waterway=riverbank];relation(${BOX})[waterway=riverbank];);out geom;`,
};
const MIRRORS = [
  "https://overpass-api.de/api/interpreter",
  "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
];

async function load(name) {
  const file = join(dir, name + ".json");
  if (!existsSync(file)) {
    await mkdir(dir, { recursive: true });
    for (const url of MIRRORS) {
      const res = await fetch(url, {
        method: "POST",
        headers: { "User-Agent": "portfolio-map-builder/1.0" },
        body: new URLSearchParams({
          data: `[out:json][timeout:170];${QUERIES[name]}`,
        }),
      });
      if (res.ok) {
        await writeFile(file, await res.text());
        break;
      }
    }
  }
  return JSON.parse(await readFile(file, "utf8")).elements;
}

// Metres east and south of the map's top-left corner.
const LAT0 = N, LON0 = W;
const KX = 111320 * Math.cos(((S + N) / 2) * (Math.PI / 180));
const KY = 110540;
const px = (lon) => Math.round((lon - LON0) * KX);
const py = (lat) => Math.round((LAT0 - lat) * KY);
const pt = (g) => [px(g.lon), py(g.lat)];

// Douglas-Peucker on [x, y] points.
function simplify(points, tolerance) {
  if (points.length < 3) return points;
  const keep = new Uint8Array(points.length);
  keep[0] = keep[points.length - 1] = 1;
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a], [bx, by] = points[b];
    const dx = bx - ax, dy = by - ay;
    const len = Math.hypot(dx, dy) || 1;
    let far = 0, index = -1;
    for (let i = a + 1; i < b; i++) {
      const d = Math.abs(dy * points[i][0] - dx * points[i][1] + bx * ay - by * ax) / len;
      if (d > far) (far = d), (index = i);
    }
    if (far > tolerance) {
      keep[index] = 1;
      stack.push([a, index], [index, b]);
    }
  }
  return points.filter((_, i) => keep[i]);
}
// A closed ring starts and ends on the same point, which would collapse it, so
// it is simplified as two halves split at the point farthest from the start.
function simplifyRing(points, tolerance) {
  let far = 0, k = 0;
  points.forEach(([x, y], i) => {
    const d = Math.hypot(x - points[0][0], y - points[0][1]);
    if (d > far) (far = d), (k = i);
  });
  if (k === 0) return points;
  return [...simplify(points.slice(0, k + 1), tolerance), ...simplify(points.slice(k), tolerance).slice(1)];
}
const flat = (points) => points.flat();

// Joins way pieces that share end nodes into the longest chains possible.
function chain(ways) {
  const pieces = ways.map((w) => ({ nodes: [...w.nodes], geo: w.geometry.map(pt) }));
  const out = [];
  while (pieces.length) {
    const cur = pieces.shift();
    let grew = true;
    while (grew) {
      grew = false;
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        const end = cur.nodes.at(-1), start = cur.nodes[0];
        if (p.nodes[0] === end) {
          cur.nodes.push(...p.nodes.slice(1)); cur.geo.push(...p.geo.slice(1));
        } else if (p.nodes.at(-1) === start) {
          cur.nodes.unshift(...p.nodes.slice(0, -1)); cur.geo.unshift(...p.geo.slice(0, -1));
        } else if (p.nodes.at(-1) === end) {
          cur.nodes.push(...p.nodes.slice(0, -1).reverse()); cur.geo.push(...p.geo.slice(0, -1).reverse());
        } else if (p.nodes[0] === start) {
          cur.nodes.unshift(...p.nodes.slice(1).reverse()); cur.geo.unshift(...p.geo.slice(1).reverse());
        } else continue;
        pieces.splice(i, 1);
        grew = grew || true;
        i--;
      }
    }
    out.push(cur);
  }
  return out;
}

const [roads, coast, named, rail, riverbanks, busstops] = await Promise.all(
  ["roads", "coast", "water", "rail", "riverbanks", "busstops"].map(load),
);
const seenWater = new Set();
const water = [...named, ...riverbanks].filter(
  (e) => !seenWater.has(e.type + e.id) && seenWater.add(e.type + e.id),
);
const maxX = px(E), maxY = py(S);

// Land: the coastline runs with land on its left (north-west to south-east
// here), so the land is closed off round the eastern edge of the map.
const coastChains = chain(coast.filter((w) => w.nodes[0] !== w.nodes.at(-1)));
const main = coastChains.sort((a, b) => b.geo.length - a.geo.length)[0];
const shore = simplify(main.geo, 5);
const land = [
  ...shore,
  [shore.at(-1)[0], maxY + 50],
  [maxX + 50, maxY + 50],
  [maxX + 50, -50],
  [shore[0][0], -50],
];
const islands = coast
  .filter((w) => w.nodes[0] === w.nodes.at(-1))
  .map((w) => flat(simplifyRing(w.geometry.map(pt), 4)));

// Lakes, ponds and wide rivers as filled shapes; narrow rivers as lines.
const lakes = [];
const rivers = [];
for (const e of water) {
  if (e.type === "way" && e.tags.waterway === "river")
    rivers.push(flat(simplify(e.geometry.map(pt), 6)));
  else if (e.type === "way" && e.nodes[0] === e.nodes.at(-1))
    lakes.push(flat(simplifyRing(e.geometry.map(pt), 3)));
  else if (e.type === "relation") {
    const outers = e.members.filter((m) => m.type === "way" && m.role !== "inner" && m.geometry);
    const ways = outers.map((m) => ({ nodes: m.geometry.map((g) => g.lat + "," + g.lon), geometry: m.geometry }));
    for (const ring of chain(ways)) lakes.push(flat(simplifyRing(ring.geo, 4)));
  }
}
const railways = rail.map((w) => flat(simplify(w.geometry.map(pt), 6)));

// The road network, split into edges between junctions so buses can route.
const CLASS = { trunk: 0, trunk_link: 0, primary: 1, primary_link: 1, secondary: 2, tertiary: 3 };
const uses = new Map();
for (const w of roads) for (const n of w.nodes) uses.set(n, (uses.get(n) ?? 0) + 1);
const junction = new Map();
const nodes = [];
const idOf = (n, g) => {
  if (!junction.has(n)) {
    junction.set(n, nodes.length / 2);
    nodes.push(...g);
  }
  return junction.get(n);
};
let edges = [];
for (const w of roads) {
  const cls = CLASS[w.tags.highway];
  let start = 0;
  for (let i = 1; i < w.nodes.length; i++) {
    if (i < w.nodes.length - 1 && uses.get(w.nodes[i]) < 2) continue;
    const line = simplify(w.geometry.slice(start, i + 1).map(pt), 4);
    let len = 0;
    for (let k = 1; k < line.length; k++) len += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
    const a = idOf(w.nodes[start], line[0]);
    const b = idOf(w.nodes[i], line.at(-1));
    if (a !== b) edges.push([a, b, cls, Math.round(len), flat(line)]);
    start = i;
  }
}

// Keep only the largest connected network, so every stop can reach every other.
const links = new Map();
for (const [a, b] of edges) {
  (links.get(a) ?? links.set(a, []).get(a)).push(b);
  (links.get(b) ?? links.set(b, []).get(b)).push(a);
}
let best = new Set();
const seen = new Set();
for (const start of links.keys()) {
  if (seen.has(start)) continue;
  const group = new Set([start]);
  const queue = [start];
  while (queue.length) for (const n of links.get(queue.pop())) if (!group.has(n)) group.add(n), queue.push(n);
  group.forEach((n) => seen.add(n));
  if (group.size > best.size) best = group;
}
edges = edges.filter(([a]) => best.has(a));

// Real bus stops, placed exactly on their road: the road is split there, so a
// bus can stop at it and you can board from it. Stops on both sides of the
// same road become one.
const lineLength = (line) => {
  let len = 0;
  for (let k = 1; k < line.length; k++) len += Math.hypot(line[k][0] - line[k - 1][0], line[k][1] - line[k - 1][1]);
  return Math.round(len);
};
const stopNames = new Map();
for (const s of busstops) {
  if (s.lat === undefined) continue;
  const x = px(s.lon), y = py(s.lat);
  const name = (s.tags["name:en"] || s.tags.name || "").trim();
  const near = [...stopNames.keys()].find((n) => Math.hypot(nodes[n * 2] - x, nodes[n * 2 + 1] - y) < 60);
  if (near !== undefined) {
    if (!stopNames.get(near) && /^[\x20-\x7e]+$/.test(name)) stopNames.set(near, name);
    continue;
  }
  let pick = null;
  edges.forEach((e, index) => {
    const line = [];
    for (let i = 0; i < e[4].length; i += 2) line.push([e[4][i], e[4][i + 1]]);
    for (let k = 1; k < line.length; k++) {
      const [ax, ay] = line[k - 1], [bx, by] = line[k];
      const dx = bx - ax, dy = by - ay;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
      const qx = ax + dx * t, qy = ay + dy * t;
      const d = Math.hypot(qx - x, qy - y);
      if (d < 50 && (!pick || d < pick.d)) pick = { d, index, k, q: [Math.round(qx), Math.round(qy)], line };
    }
  });
  if (!pick) continue;
  const [a, b, cls] = edges[pick.index];
  const ends = [[a, pick.line[0]], [b, pick.line.at(-1)]];
  const end = ends.find(([, p]) => Math.hypot(p[0] - pick.q[0], p[1] - pick.q[1]) < 15);
  let node;
  if (end) node = end[0];
  else {
    node = nodes.length / 2;
    nodes.push(...pick.q);
    best.add(node);
    const first = [...pick.line.slice(0, pick.k), pick.q];
    const second = [pick.q, ...pick.line.slice(pick.k)];
    edges.splice(pick.index, 1, [a, node, cls, lineLength(first), flat(first)], [node, b, cls, lineLength(second), flat(second)]);
  }
  if (!stopNames.has(node)) stopNames.set(node, /^[\x20-\x7e]+$/.test(name) ? name : "");
}

const nearestNode = (x, y) => {
  let pick = -1, dist = Infinity;
  // A place's bus stops at the nearest real stop if there is one close by.
  for (const n of stopNames.keys()) {
    const d = Math.hypot(nodes[n * 2] - x, nodes[n * 2 + 1] - y);
    if (d < dist) (dist = d), (pick = n);
  }
  if (dist < 600) return pick;
  for (const n of best) {
    const d = Math.hypot(nodes[n * 2] - x, nodes[n * 2 + 1] - y);
    if (d < dist) (dist = d), (pick = n);
  }
  return pick;
};

// Real places, at their OpenStreetMap positions. Stops get a bus.
const PLACES = [
  ["railway", "Kannur Railway Station", 11.87182, 75.36761, true, "Where every trip starts. Trains between Mangaluru and Shoranur stop here."],
  ["payyambalam", "Payyambalam Beach", 11.88153, 75.34304, true, "A long beach right next to town, with a park and wide sunsets."],
  ["fort", "St. Angelo Fort", 11.85404, 75.37183, true, "Built by the Portuguese in 1505, looking out over the Arabian Sea."],
  ["arakkal", "Arakkal Museum", 11.85945, 75.3783, false, "Part of the palace of the Arakkal family, Kerala's only Muslim royal line."],
  ["lighthouse", "Kannur Lighthouse", 11.86048, 75.35593, false, "Up on the cliff above Baby Beach, with a small museum beside it."],
  ["folklore", "Kerala Folklore Academy", 11.9121, 75.357, true, "In Chirakkal. It keeps the songs, crafts and theyyam of North Kerala."],
  ["valapattanam", "Valapattanam", 11.92738, 75.34637, true, "A river town long known for its timber trade."],
  ["azhikkal", "Azhikkal Beach", 11.93654, 75.30813, true, "Where the Valapattanam river meets the sea. Mirzah hangs out here."],
  ["azhikkal-light", "Azhikkal Lighthouse", 11.94225, 75.30227, false, "The lighthouse guarding the river mouth and Azhikkal port."],
  ["university", "Kannur University", 11.98236, 75.36539, true, "The Mangattuparamba campus, on the hill above the river."],
  ["muthappan", "Parassinikadavu Muthappan Temple", 11.98278, 75.40135, true, "On the river bank. The Muthappan theyyam is performed here every day."],
  ["snakepark", "Parassinikadavu Snake Park", 11.98934, 75.38845, false, "Snakes, lizards and other reptiles, a short walk from the temple."],
  ["thottada", "Thottada Beach", 11.83597, 75.40546, true, "A quiet beach with red laterite cliffs."],
  ["nadal", "Nadal", 11.82597, 75.42535, true, "A village on the coast road between Kannur and Thalassery."],
  ["muzhappilangad", "Muzhappilangad Drive-in Beach", 11.79445, 75.44095, true, "A long, firm beach you can actually drive along."],
  ["dharmadam", "Dharmadam Island", 11.77654, 75.4558, true, "A small green island just off the shore, reachable on foot at low tide."],
  ["gundert", "Gundert Bungalow", 11.76776, 75.4807, false, "Hermann Gundert lived here while writing an early Malayalam–English dictionary."],
  ["thalassery", "Thalassery Fort", 11.74812, 75.48664, true, "Built by the British East India Company in 1708."],
  ["overbury", "Overbury's Folly", 11.75034, 75.48434, false, "A seaside lookout in Thalassery."],
];
const places = PLACES.map(([id, name, lat, lon, stop, blurb]) => {
  const x = px(lon), y = py(lat);
  return { id, name, x, y, blurb, ...(stop ? { stop: nearestNode(x, y) } : {}) };
});

// Renumber the junctions that survived.
const keep = [...new Set(edges.flatMap(([a, b]) => [a, b]).concat(places.filter((p) => "stop" in p).map((p) => p.stop)))];
const renumber = new Map(keep.map((n, i) => [n, i]));
const out = {
  attribution: "Map data © OpenStreetMap contributors",
  size: [maxX, maxY],
  land: flat(land),
  islands,
  lakes,
  rivers,
  railways,
  nodes: keep.flatMap((n) => [nodes[n * 2], nodes[n * 2 + 1]]),
  edges: edges.map(([a, b, cls, len, line]) => [renumber.get(a), renumber.get(b), cls, len, line]),
  places: places.map((p) => ("stop" in p ? { ...p, stop: renumber.get(p.stop) } : p)),
  busStops: [...stopNames].map(([n, name]) => [renumber.get(n), name]),
};
await mkdir("public/kannur", { recursive: true });
await writeFile("public/kannur/map.json", JSON.stringify(out));
console.log("map.json", JSON.stringify(out).length, "bytes,", out.edges.length, "roads,", out.busStops.length, "bus stops,", out.places.length, "places");
