"use client";

import { useEffect, useRef, useState } from "react";
import keys from "../keys.module.css";
import { connect, type Live, type Visitor } from "./live";
import { isMirzah, ownerKey, prove } from "./owner";
import { loadWorld, SCALE, type Place, type World } from "./world";
import styles from "./kannur.module.css";

// Fast-forwarded: a kilometre on foot takes about 25 seconds.
const WALK = 40;
// The bus: top speed, how hard it speeds up and brakes, and how long it waits.
const BUS_TOP = 260;
const BUS_PULL = 140;
const BUS_WAIT = 0.6;
const NEAR_STOP = 35;
const NEAR_PLACE = 70;
const NEAR_TALK = 45;
const EARSHOT = 150;
const SHIRTS = [
  "#e0b13a",
  "#3fa7a0",
  "#d9694a",
  "#8c6cc9",
  "#5aa04f",
  "#e27aa6",
];
const MIRZAH_SHIRT = "#3d6fd8";
// Names go on a sharper layer above the pixel map so they stay readable.
const SHARP = 3;

type Ride = {
  to: Place;
  points: { x: number; y: number }[];
  halts: { at: number; name: string }[];
  length: number;
  done: number;
  speed: number;
  wait: number;
  heading: number;
};
type Other = Visitor & {
  seen: number;
  mirzah: boolean;
  said?: string;
  saidAt?: number;
};
type Line = {
  key: string;
  from: string;
  name: string;
  mine: boolean;
  text: string;
  at: number;
};
type Prompt =
  | { kind: "stop"; node: number; name: string }
  | { kind: "mirzah" }
  | { kind: "live-mirzah" };
type Dir = "up" | "down" | "left" | "right";
const STEP: Record<Dir, [number, number]> = {
  up: [0, -1],
  down: [0, 1],
  left: [-1, 0],
  right: [1, 0],
};
const KEYS: Record<string, Dir> = {
  arrowup: "up",
  w: "up",
  "2": "up",
  arrowdown: "down",
  s: "down",
  "8": "down",
  arrowleft: "left",
  a: "left",
  "4": "left",
  arrowright: "right",
  d: "right",
  "6": "right",
};

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}
const title = (text: string) =>
  text.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());

// A little top-down person, 5 pixels wide.
function person(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shirt: string,
  frame: number,
) {
  const px = (dx: number, dy: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + dx, y + dy, w, h);
  };
  px(-2, 3, 5, 2, "#0004");
  px(-1, -6, 3, 1, "#20160f");
  px(-2, -5, 5, 1, "#20160f");
  px(-1, -4, 3, 2, "#a8704a");
  px(-2, -2, 5, 3, shirt);
  px(-1, 1, 3, 1, "#2a3550");
  px(frame ? -1 : 0, 2, 1, 1, "#2a3550");
  px(frame ? 1 : 0, 2, 1, 1, "#2a3550");
}

// A red bus seen from above, pointing right; it is turned to face the road.
let busSprite: HTMLCanvasElement | undefined;
function bus(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  heading: number,
) {
  if (!busSprite) {
    busSprite = document.createElement("canvas");
    busSprite.width = 18;
    busSprite.height = 10;
    const b = busSprite.getContext("2d")!;
    b.fillStyle = "#0005";
    b.fillRect(2, 2, 16, 8);
    b.fillStyle = "#c8312a";
    b.fillRect(0, 0, 16, 8);
    b.fillStyle = "#f2dfb0";
    b.fillRect(0, 3, 16, 2);
    b.fillStyle = "#1d2433";
    for (let i = 2; i < 13; i += 3) {
      b.fillRect(i, 1, 2, 1);
      b.fillRect(i, 6, 2, 1);
    }
    b.fillStyle = "#9fd0ff";
    b.fillRect(14, 1, 2, 6);
  }
  ctx.save();
  ctx.imageSmoothingEnabled = false;
  ctx.translate(x, y);
  ctx.rotate(heading);
  ctx.drawImage(busSprite, -8, -4);
  ctx.restore();
}

function stopSign(ctx: CanvasRenderingContext2D, x: number, y: number) {
  ctx.fillStyle = "#2a2a33";
  ctx.fillRect(x, y - 6, 1, 7);
  ctx.fillStyle = "#2f6fc0";
  ctx.fillRect(x - 2, y - 10, 5, 4);
  ctx.fillStyle = "#fff";
  ctx.fillRect(x - 1, y - 9, 3, 2);
}

let fontPx = 17;
function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tone = "#fff1d0",
) {
  ctx.font = `400 ${fontPx}px "Jersey 10", monospace`;
  const w = Math.ceil(ctx.measureText(text).width) + 8;
  const left = Math.round(x * SHARP - w / 2);
  const top = Math.round(y * SHARP) - fontPx;
  ctx.fillStyle = "#151824cc";
  ctx.fillRect(left, top, w, fontPx);
  ctx.fillStyle = tone;
  ctx.fillText(text, left + 4, top + fontPx * 0.78);
}

// An arrow at the edge of the view pointing at somewhere off screen.
function pointer(
  ctx: CanvasRenderingContext2D,
  dx: number,
  dy: number,
  w: number,
  h: number,
  text: string,
) {
  const angle = Math.atan2(dy, dx);
  const reach = Math.min(
    (w / 2 - 14) / Math.max(1e-6, Math.abs(Math.cos(angle))),
    (h / 2 - 18) / Math.max(1e-6, Math.abs(Math.sin(angle))),
  );
  const x = (w / 2 + Math.cos(angle) * reach) * SHARP;
  const y = (h / 2 + Math.sin(angle) * reach) * SHARP;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = "#f2c14e";
  ctx.strokeStyle = "#151824";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(14, 0);
  ctx.lineTo(-8, -10);
  ctx.lineTo(-3, 0);
  ctx.lineTo(-8, 10);
  ctx.closePath();
  ctx.stroke();
  ctx.fill();
  ctx.restore();
  label(
    ctx,
    text,
    x / SHARP - Math.cos(angle) * 12,
    y / SHARP - Math.sin(angle) * 8 + 4,
  );
}

export function KannurGame() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const names = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const me = useRef<Visitor | null>(null);
  const owner = useRef<CryptoKey | null>(null);
  const home = useRef({ x: 0, y: 0 });
  const others = useRef(new Map<string, Other>());
  const live = useRef<Live | null>(null);
  const held = useRef(new Set<Dir>());
  const ride = useRef<Ride | null>(null);
  const target = useRef<Place | null>(null);
  const visited = useRef(new Set<string>());
  const lastSaid = useRef(0);
  const mySaying = useRef("");
  const tab = useRef("all");
  const [ready, setReady] = useState(false);
  const [isOwner, setIsOwner] = useState(false);
  const [started, setStarted] = useState(false);
  const [name, setName] = useState("");
  const [seen, setSeen] = useState<string[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [card, setCard] = useState<Place | null>(null);
  const [picking, setPicking] = useState<{ node: number; name: string } | null>(
    null,
  );
  const [riding, setRiding] = useState<{
    to: string;
    left: number;
    stop: string;
  } | null>(null);
  const [talk, setTalk] = useState(0);
  const [online, setOnline] = useState<
    { id: string; name: string; mirzah: boolean; near: boolean }[]
  >([]);
  const [bubbles, setBubbles] = useState<
    { id: string; text: string; x: number; y: number }[]
  >([]);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatWith, setChatWith] = useState("all");
  const [log, setLog] = useState<Line[]>([]);
  const [unread, setUnread] = useState<Record<string, number>>({});
  const [draft, setDraft] = useState("");
  const [toast, setToast] = useState("");
  const [away, setAway] = useState(false);
  const count = seen.length;

  useEffect(() => {
    let alive = true;
    visited.current = new Set(read<string[]>("kannur-visited", []));
    setSeen([...visited.current]);
    setName(read("kannur-name", ""));
    Promise.all([loadWorld(), ownerKey()]).then(([w, key]) => {
      if (!alive) return;
      world.current = w;
      owner.current = key;
      setIsOwner(Boolean(key));
      setPlaces(w.data.places);
      const spot = w.data.places.find((p) => p.id === "azhikkal")!;
      home.current = { x: spot.x + 30, y: spot.y };
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  // The view fills its box: phones get a tall view, wide screens a wide one.
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => {
      const pixel = Math.max(
        2.5,
        Math.min(el.clientWidth, el.clientHeight * 1.6) / 340,
      );
      const w = Math.max(100, Math.round(el.clientWidth / pixel));
      const h = Math.max(100, Math.round(el.clientHeight / pixel));
      for (const [c, k] of [
        [canvas.current, 1],
        [names.current, SHARP],
      ] as const)
        if (c && (c.width !== w * k || c.height !== h * k)) {
          c.width = w * k;
          c.height = h * k;
        }
    };
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    fit();
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    tab.current = chatOpen ? chatWith : "";
  }, [chatOpen, chatWith]);

  // Opening a conversation marks it read.
  function showChat(key: string, open = true) {
    setChatWith(key);
    setChatOpen(open);
    if (open) setUnread((u) => ({ ...u, [key]: 0 }));
  }

  function start() {
    const w = world.current;
    if (!w) return;
    const mine = Boolean(owner.current);
    const clean = mine
      ? "Mirzah"
      : name.replace(/\s+/g, " ").trim().slice(0, 16) ||
        "Visitor " + Math.floor(Math.random() * 900 + 100);
    if (!mine) write("kannur-name", name.trim() ? clean : "");
    // Visitors step off the train at Kannur; Mirzah starts at home.
    const station = w.data.places.find((p) => p.id === "railway")!;
    const spawn = mine ? home.current : w.node(station.stop!);
    me.current = {
      id: (mine ? "m-" : "") + Math.random().toString(36).slice(2, 10),
      name: clean,
      shirt: mine
        ? MIRZAH_SHIRT
        : SHIRTS[Math.floor(Math.random() * SHIRTS.length)],
      // A step or two apart, so two people arriving together don't overlap.
      x: spawn.x + (Math.random() - 0.5) * 24,
      y: spawn.y + (Math.random() - 0.5) * 24,
      riding: false,
    };
    setStarted(true);
    box.current?.focus({ preventScroll: true });
  }

  function addLine(line: Line) {
    setLog((l) => [...l.slice(-99), line]);
    if (tab.current !== line.key)
      setUnread((u) => ({ ...u, [line.key]: (u[line.key] ?? 0) + 1 }));
  }

  // Live visitors: share where you are, hear everyone else.
  useEffect(() => {
    if (!started) return;
    const you = me.current!;
    const channel = connect((message) => {
      if (message.type === "bye") {
        others.current.delete(message.id);
        return;
      }
      const from = message.from;
      if (from.id === you.id) return;
      const before = others.current.get(from.id);
      const next: Other = {
        ...before,
        ...from,
        seen: Date.now(),
        mirzah: before?.mirzah ?? false,
      };
      others.current.set(from.id, next);
      if (!before) {
        if (owner.current) setToast(from.name + " just arrived");
      }
      if (from.owner && !next.mirzah)
        isMirzah(from.id, from.owner).then((ok) => {
          const o = others.current.get(from.id);
          if (o && ok && !o.mirzah) {
            o.mirzah = true;
            if (!owner.current) setToast("★ Mirzah is online. Say hi!");
          }
        });
      if (message.type === "chat") {
        const text = message.text.replace(/\s+/g, " ").trim().slice(0, 120);
        if (!text) return;
        if (message.to && message.to !== you.id) return;
        const key = message.to ? from.id : "all";
        addLine({
          key,
          from: from.id,
          name: from.name,
          mine: false,
          text,
          at: Date.now(),
        });
        if (message.to && tab.current !== key)
          setToast("Private message from " + from.name);
        if (
          !message.to &&
          Math.hypot(next.x - you.x, next.y - you.y) < EARSHOT
        ) {
          next.said = text;
          next.saidAt = Date.now();
        }
      }
    });
    live.current = channel;
    let lastSent = 0;
    let lastX = NaN;
    let lastY = NaN;
    let proofAt = 0;
    const share = setInterval(async () => {
      if (owner.current && Date.now() - proofAt > 60_000) {
        proofAt = Date.now();
        you.owner = await prove(owner.current, you.id);
      }
      // Four times a second while moving, every two seconds while still.
      const moved = you.x !== lastX || you.y !== lastY;
      if (!moved && Date.now() - lastSent < 2000) return;
      lastSent = Date.now();
      lastX = you.x;
      lastY = you.y;
      channel.send({ type: "pos", from: you });
    }, 250);
    const leave = () => channel.send({ type: "bye", id: you.id });
    window.addEventListener("pagehide", leave);
    return () => {
      leave();
      window.removeEventListener("pagehide", leave);
      clearInterval(share);
      channel.close();
    };
  }, [started]);

  // The game loop.
  useEffect(() => {
    if (!started) return;
    const ctx = canvas.current!.getContext("2d")!;
    const text = names.current!.getContext("2d")!;
    const w = world.current!;
    const overview = w.overview(110);
    const miniCtx = mini.current!.getContext("2d")!;
    mini.current!.width = overview.canvas.width;
    mini.current!.height = overview.canvas.height;
    const stops = [...w.stops.keys()].map((n) => ({ n, ...w.node(n) }));
    const placeStops = new Map(
      w.data.places
        .filter((p) => p.stop !== undefined)
        .map((p) => [p.stop!, p]),
    );
    let frame = 0;
    let last = performance.now();
    let walkPhase = 0;
    let lastUi = 0;
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (document.documentElement.dataset.power === "off") return;
      const you = me.current!;
      const VIEW_W = ctx.canvas.width;
      const VIEW_H = ctx.canvas.height;

      // Move: on the bus along the road, or on foot over land.
      const trip = ride.current;
      let haltName = "";
      if (trip) {
        if (trip.wait > 0) {
          trip.wait -= dt;
          haltName = trip.halts[0]?.name ?? "";
          if (trip.wait <= 0) trip.halts.shift();
        } else {
          // Speed up from each stop and brake smoothly into the next one.
          const next = trip.halts[0]?.at ?? trip.length;
          const room = Math.max(0, next - trip.done);
          trip.speed = Math.min(
            BUS_TOP,
            trip.speed + BUS_PULL * dt,
            Math.sqrt(2 * BUS_PULL * room) + 4,
          );
          trip.done = Math.min(next, trip.done + trip.speed * dt);
          if (trip.done >= next - 0.5 && trip.halts.length) {
            trip.wait = BUS_WAIT;
            trip.speed = 0;
          }
        }
        // Where the bus is, and which way the road runs just ahead of it.
        const at = (dist: number) => {
          let left = dist;
          for (let i = 1; i < trip.points.length; i++) {
            const a = trip.points[i - 1];
            const b = trip.points[i];
            const seg = Math.hypot(b.x - a.x, b.y - a.y);
            if (left <= seg || i === trip.points.length - 1) {
              const t = seg ? Math.min(1, left / seg) : 1;
              return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
            }
            left -= seg;
          }
          return trip.points.at(-1)!;
        };
        const here = at(trip.done);
        const ahead = at(Math.min(trip.length, trip.done + 18));
        const behind = at(Math.max(0, trip.done - 6));
        you.x = here.x;
        you.y = here.y;
        if (Math.hypot(ahead.x - behind.x, ahead.y - behind.y) > 2) {
          const want = Math.atan2(ahead.y - behind.y, ahead.x - behind.x);
          let turn = want - trip.heading;
          turn = Math.atan2(Math.sin(turn), Math.cos(turn));
          trip.heading += turn * Math.min(1, dt * 10);
        }
        if (trip.done >= trip.length - 0.5) {
          ride.current = null;
          you.riding = false;
          setRiding(null);
        }
      } else if (held.current.size) {
        let dx = 0;
        let dy = 0;
        for (const d of held.current) {
          dx += STEP[d][0];
          dy += STEP[d][1];
        }
        const len = Math.hypot(dx, dy) || 1;
        const nx = you.x + (dx / len) * WALK * dt;
        const ny = you.y + (dy / len) * WALK * dt;
        if (w.walkable(nx, ny)) {
          you.x = nx;
          you.y = ny;
        } else if (w.walkable(nx, you.y)) you.x = nx;
        else if (w.walkable(you.x, ny)) you.y = ny;
        walkPhase += dt * 8;
      }

      // Draw the world around you.
      const { left, top } = w.draw(ctx, you.x, you.y);
      const shown = names.current!.clientWidth || VIEW_W * SHARP;
      fontPx = Math.round(
        Math.min(22, Math.max(13, (12 * VIEW_W * SHARP) / shown)),
      );
      text.clearRect(0, 0, text.canvas.width, text.canvas.height);
      const sx = (x: number) => Math.round(x / SCALE - left);
      const sy = (y: number) => Math.round(y / SCALE - top);
      const inView = (x: number, y: number, m: number) =>
        x > -m && y > -m && x < VIEW_W + m && y < VIEW_H + m;
      for (const s of stops) {
        const x = sx(s.x);
        const y = sy(s.y);
        if (!inView(x, y, 10)) continue;
        stopSign(ctx, x, y);
        if (!trip && Math.hypot(s.x - you.x, s.y - you.y) < 160)
          label(
            text,
            placeStops.get(s.n)?.name ??
              (title(w.stops.get(s.n) || "") || "Bus stop"),
            x,
            y - 11,
            "#bcd8ff",
          );
      }
      for (const p of w.data.places) {
        const x = sx(p.x);
        const y = sy(p.y);
        if (!inView(x, y, 60)) continue;
        ctx.fillStyle = "#2a1d14";
        ctx.fillRect(x, y - 8, 1, 9);
        ctx.fillStyle = visited.current.has(p.id) ? "#f2c14e" : "#e2553f";
        ctx.fillRect(x + 1, y - 8, 5, 4);
        label(text, p.name, x, y - 10);
      }
      const t = now / 1000;
      const nowMs = Date.now();
      let liveMirzah: Other | undefined;
      const said: { id: string; text: string; x: number; y: number }[] = [];
      const list: {
        id: string;
        name: string;
        mirzah: boolean;
        near: boolean;
      }[] = [];
      for (const [id, o] of others.current) {
        if (nowMs - o.seen > 6000) {
          others.current.delete(id);
          continue;
        }
        if (o.mirzah) liveMirzah = o;
        const near =
          !o.riding &&
          !you.riding &&
          Math.hypot(o.x - you.x, o.y - you.y) < EARSHOT;
        list.push({ id, name: o.name, mirzah: o.mirzah, near });
        const x = sx(o.x);
        const y = sy(o.y);
        if (!inView(x, y, 40)) continue;
        if (o.riding) bus(ctx, x, y, 0);
        else person(ctx, x, y, o.shirt, Math.floor(t * 4) % 2);
        label(
          text,
          o.mirzah ? "★ Mirzah" : o.name,
          x,
          y - 8,
          o.mirzah ? "#f2c14e" : undefined,
        );
        if (o.said && nowMs - (o.saidAt ?? 0) < 7000)
          said.push({ id, text: o.said, x: x / VIEW_W, y: (y - 12) / VIEW_H });
      }
      // Mirzah is always at home: in person when he is online, otherwise as
      // himself standing by the beach.
      const mirzahHere = !owner.current && !liveMirzah;
      if (mirzahHere) {
        const x = sx(home.current.x);
        const y = sy(home.current.y);
        if (inView(x, y, 40)) {
          person(ctx, x, y, MIRZAH_SHIRT, Math.floor(t * 1.5) % 2);
          label(text, "Mirzah (at home)", x, y - 8);
        }
      }
      if (trip) bus(ctx, sx(you.x), sy(you.y), trip.heading);
      else
        person(
          ctx,
          sx(you.x),
          sy(you.y),
          you.shirt,
          held.current.size ? Math.floor(walkPhase) % 2 : 0,
        );
      if (owner.current && !trip)
        label(text, "★ You", sx(you.x), sy(you.y) - 8, "#f2c14e");
      if (nowMs - lastSaid.current < 7000 && mySaying.current)
        said.push({
          id: "me",
          text: mySaying.current,
          x: sx(you.x) / VIEW_W,
          y: (sy(you.y) - 12) / VIEW_H,
        });

      // After a bus ride, an arrow points the way to the place itself.
      const goal = target.current;
      if (goal && !trip) {
        const dx = goal.x - you.x;
        const dy = goal.y - you.y;
        const far = Math.hypot(dx, dy);
        if (visited.current.has(goal.id) || far < NEAR_PLACE)
          target.current = null;
        else if (
          Math.abs(dx / SCALE) > VIEW_W / 2 - 10 ||
          Math.abs(dy / SCALE) > VIEW_H / 2 - 10
        )
          pointer(
            text,
            dx,
            dy,
            VIEW_W,
            VIEW_H,
            far >= 1000
              ? (far / 1000).toFixed(1) + " km"
              : Math.round(far / 10) * 10 + " m",
          );
      }

      // Minimap: the whole district, everyone on it, you in red.
      miniCtx.drawImage(overview.canvas, 0, 0);
      const k = overview.k;
      miniCtx.fillStyle = "#fff";
      for (const o of others.current.values())
        miniCtx.fillRect(
          Math.round(o.x * k) - 1,
          Math.round(o.y * k) - 1,
          2,
          2,
        );
      miniCtx.fillStyle = "#f2c14e";
      const m = liveMirzah ?? (owner.current ? null : home.current);
      if (m)
        miniCtx.fillRect(
          Math.round(m.x * k) - 1,
          Math.round(m.y * k) - 1,
          3,
          3,
        );
      miniCtx.fillStyle = "#ff4d3d";
      miniCtx.fillRect(
        Math.round(you.x * k) - 1,
        Math.round(you.y * k) - 1,
        3,
        3,
      );

      // What is around you, a few times a second.
      if (now - lastUi < 150) return;
      lastUi = now;
      if (trip) {
        setRiding({
          to: trip.to.name,
          left: (trip.length - trip.done) / 1000,
          stop: haltName ? title(haltName) : "",
        });
        setPrompt(null);
      } else {
        const stop = stops.find(
          (s) => Math.hypot(s.x - you.x, s.y - you.y) < NEAR_STOP,
        );
        const atHome =
          Math.hypot(home.current.x - you.x, home.current.y - you.y) <
          NEAR_TALK;
        const nearLive =
          liveMirzah &&
          Math.hypot(liveMirzah.x - you.x, liveMirzah.y - you.y) < NEAR_TALK;
        setPrompt(
          nearLive
            ? { kind: "live-mirzah" }
            : mirzahHere && atHome
              ? { kind: "mirzah" }
              : stop
                ? {
                    kind: "stop",
                    node: stop.n,
                    name:
                      placeStops.get(stop.n)?.name ??
                      (title(w.stops.get(stop.n) || "") || "Bus stop"),
                  }
                : null,
        );
        for (const p of w.data.places)
          if (
            !visited.current.has(p.id) &&
            Math.hypot(p.x - you.x, p.y - you.y) < NEAR_PLACE
          ) {
            visited.current.add(p.id);
            write("kannur-visited", [...visited.current]);
            setSeen([...visited.current]);
            setCard(p);
          }
        if (owner.current)
          setAway(
            Math.hypot(home.current.x - you.x, home.current.y - you.y) > 300,
          );
      }
      setOnline((before) =>
        JSON.stringify(before) === JSON.stringify(list) ? before : list,
      );
      setBubbles(said);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [started]);

  function say() {
    const text = draft.replace(/\s+/g, " ").trim().slice(0, 120);
    const you = me.current;
    if (!text || !you) return;
    const to = chatWith === "all" ? undefined : chatWith;
    if (!to) mySaying.current = text;
    // At most one message a second: a quicker one waits its turn.
    const wait = Math.max(0, lastSaid.current + 1000 - Date.now());
    lastSaid.current = Date.now() + wait;
    setTimeout(
      () =>
        live.current?.send({
          type: "chat",
          from: you,
          text,
          ...(to ? { to } : {}),
        }),
      wait,
    );
    addLine({
      key: chatWith,
      from: you.id,
      name: you.name,
      mine: true,
      text,
      at: Date.now(),
    });
    setDraft("");
  }

  function interact() {
    if (!started || ride.current) return;
    if (prompt?.kind === "mirzah") setTalk((n) => n + 1);
    else if (prompt?.kind === "live-mirzah") {
      const m = online.find((o) => o.mirzah);
      if (m) showChat(m.id);
    } else if (prompt?.kind === "stop")
      setPicking({ node: prompt.node, name: prompt.name });
  }

  function board(to: Place) {
    const w = world.current!;
    const from = picking!;
    const path = w.route(from.node, to.stop!);
    setPicking(null);
    if (!path || path.points.length < 2) return;
    const [a, b] = path.points;
    ride.current = {
      to,
      ...path,
      done: 0,
      speed: 0,
      wait: 0,
      heading: Math.atan2(b.y - a.y, b.x - a.x),
    };
    me.current!.riding = true;
    target.current = to;
    setRiding({ to: to.name, left: path.length / 1000, stop: "" });
    box.current?.focus({ preventScroll: true });
  }

  function goHome() {
    const you = me.current;
    if (!you || ride.current) return;
    you.x = home.current.x;
    you.y = home.current.y;
  }

  const destinations = places.filter(
    (p) => p.stop !== undefined && p.stop !== picking?.node,
  );
  const total = places.length || 19;
  const unreadAll = Object.values(unread).reduce((a, b) => a + b, 0);
  const people = online;
  const lines = [
    "Hey, welcome to Azhikkal! This is where the Valapattanam river meets the sea.",
    "The lighthouse up the beach guards the river mouth. Walk over, it's close.",
    `You've found ${count} of ${total} places. Thalassery's fort is worth the bus ride.`,
    "I'm not online right now, but say hi to anyone else walking around!",
  ];
  const hold = (d: Dir) => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      held.current.add(d);
    },
    onPointerUp: () => held.current.delete(d),
    onPointerCancel: () => held.current.delete(d),
    onLostPointerCapture: () => held.current.delete(d),
  });

  return (
    <section aria-label="Kannur Trip" className={styles.game + " kannur-trip"}>
      <div
        ref={box}
        className={styles.view}
        tabIndex={0}
        aria-label="Kannur map. Arrow keys or WASD to walk, 5 or E to use."
        onContextMenu={(e) => e.preventDefault()}
        onKeyDown={(e) => {
          if (
            e.target !== e.currentTarget ||
            e.metaKey ||
            e.ctrlKey ||
            e.altKey
          )
            return;
          const key = e.key.toLowerCase();
          const dir = KEYS[key];
          if (dir) {
            e.preventDefault();
            held.current.add(dir);
          } else if (key === "5" || key === "e" || key === "enter") {
            e.preventDefault();
            if (!e.repeat) interact();
          }
        }}
        onKeyUp={(e) => {
          const dir = KEYS[e.key.toLowerCase()];
          if (dir) held.current.delete(dir);
        }}
        onBlur={() => held.current.clear()}
      >
        <canvas ref={canvas} className={styles.canvas} />
        <canvas ref={names} className={styles.names} aria-hidden="true" />
        {started && (
          <>
            <div className={styles.hud}>
              <span aria-label={`Places visited: ${count} of ${total}`}>
                Places <b>{count}</b>/{total}
              </span>
              {isOwner && (
                <span className={styles.star}>
                  ★ Mirzah{away ? "" : " · home"}
                </span>
              )}
              <button
                type="button"
                className={styles.chatButton}
                aria-expanded={chatOpen}
                onClick={() => showChat(chatWith, !chatOpen)}
              >
                Chat{people.length ? ` · ${people.length + 1} here` : ""}
                {unreadAll > 0 && (
                  <i aria-label={unreadAll + " unread"}>{unreadAll}</i>
                )}
              </button>
            </div>
            <canvas ref={mini} className={styles.mini} aria-hidden="true" />
            {bubbles.map((b) => (
              <span
                key={b.id}
                className={styles.bubble}
                style={{ left: b.x * 100 + "%", top: b.y * 100 + "%" }}
              >
                {b.text}
              </span>
            ))}
            {toast && (
              <div className={styles.toast} role="status">
                {toast}
              </div>
            )}
            <div className={styles.banner} role="status">
              {riding ? (
                <>
                  <span>
                    {riding.stop
                      ? "Stop: " + riding.stop
                      : "On the bus to " + riding.to}{" "}
                    · {riding.left.toFixed(1)} km
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      ride.current &&
                      ((ride.current.done = ride.current.length),
                      (ride.current.halts = []))
                    }
                  >
                    Skip ▸▸
                  </button>
                </>
              ) : prompt?.kind === "mirzah" ? (
                "Mirzah is at home. Press 5 to talk."
              ) : prompt?.kind === "live-mirzah" ? (
                "★ Mirzah is right here. Press 5 to message him."
              ) : prompt?.kind === "stop" ? (
                `Bus stop: ${prompt.name}. Press 5 to take a bus.`
              ) : isOwner && away ? (
                <button type="button" onClick={goHome}>
                  Go home ⌂
                </button>
              ) : null}
            </div>
            <div
              className={styles.controls}
              onContextMenu={(e) => e.preventDefault()}
            >
              <div
                className={`${keys.pad} ${styles.pad}`}
                role="group"
                aria-label="Walking keys"
              >
                {(["up", "left", "right", "down"] as Dir[]).map((d) => (
                  <button
                    key={d}
                    type="button"
                    className={keys[d]}
                    aria-label={"Walk " + d}
                    {...hold(d)}
                  >
                    {{ up: "▲", down: "▼", left: "◀", right: "▶" }[d]}
                  </button>
                ))}
              </div>
              <div className={`${keys.pad} ${styles.use}`}>
                <button
                  type="button"
                  className={keys.centre}
                  aria-label="Use"
                  onClick={interact}
                >
                  5
                </button>
              </div>
            </div>
          </>
        )}

        {started && chatOpen && (
          <div className={styles.chat} role="dialog" aria-label="Chat">
            <div className={styles.tabs} role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={chatWith === "all"}
                onClick={() => showChat("all")}
              >
                Everyone{unread.all ? ` (${unread.all})` : ""}
              </button>
              {people.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  role="tab"
                  aria-selected={chatWith === p.id}
                  onClick={() => showChat(p.id)}
                >
                  {p.mirzah ? "★ Mirzah" : p.name}
                  {unread[p.id] ? ` (${unread[p.id]})` : ""}
                </button>
              ))}
              <button
                type="button"
                className={styles.close}
                aria-label="Close chat"
                onClick={() => setChatOpen(false)}
              >
                ✕
              </button>
            </div>
            <ol className={styles.log} aria-live="polite">
              {log
                .filter((l) => l.key === chatWith)
                .map((l) => (
                  <li key={l.at + l.from} data-mine={l.mine}>
                    <b>{l.mine ? "You" : l.name}</b> {l.text}
                  </li>
                ))}
              {!log.some((l) => l.key === chatWith) && (
                <li className={styles.empty}>
                  {chatWith === "all"
                    ? people.length
                      ? "Say something to everyone on the map."
                      : "Nobody else is here right now."
                    : "Only you two see these messages."}
                </li>
              )}
            </ol>
            <form
              className={styles.say}
              onSubmit={(e) => {
                e.preventDefault();
                say();
              }}
            >
              <input
                value={draft}
                maxLength={120}
                disabled={
                  chatWith === "all"
                    ? !people.length
                    : !people.some((p) => p.id === chatWith)
                }
                aria-label={
                  chatWith === "all" ? "Message everyone" : "Private message"
                }
                placeholder={
                  chatWith === "all"
                    ? "Message everyone"
                    : "Message " +
                      (people.find((p) => p.id === chatWith)?.name ?? "")
                }
                onChange={(e) => setDraft(e.target.value)}
              />
              <button type="submit" disabled={!draft.trim()}>
                Send
              </button>
            </form>
          </div>
        )}

        {!started && (
          <div className={styles.intro}>
            {isOwner ? (
              <>
                <strong>Welcome home, Mirzah</strong>
                <span>
                  You start at home in Azhikkal. Visitors see you live while you
                  are here, and you can message anyone on the map.
                </span>
                <button type="button" disabled={!ready} onClick={start}>
                  Go home to Azhikkal
                </button>
              </>
            ) : (
              <>
                <strong>A trip around Kannur</strong>
                <span>
                  Step off the train at Kannur, take the buses along the real
                  roads, and find all {total} places. Mirzah lives at Azhikkal
                  beach.
                </span>
                <label>
                  Your name
                  <input
                    value={name}
                    maxLength={16}
                    placeholder="optional"
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && ready && start()}
                  />
                </label>
                <button type="button" disabled={!ready} onClick={start}>
                  {ready
                    ? "Start at Kannur Railway Station"
                    : "Loading the map…"}
                </button>
              </>
            )}
          </div>
        )}
        {picking && (
          <div className={styles.panel} role="dialog" aria-label="Choose a bus">
            <strong>Buses from {picking.name}</strong>
            <ul>
              {destinations.map((p) => (
                <li key={p.id}>
                  <button type="button" onClick={() => board(p)}>
                    {p.name}
                    {seen.includes(p.id) ? " ✓" : ""}
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              className={styles.quiet}
              onClick={() => setPicking(null)}
            >
              Not now
            </button>
          </div>
        )}
        {talk > 0 && (
          <div className={styles.panel} role="dialog" aria-label="Mirzah">
            <strong>Mirzah</strong>
            <p>{lines[(talk - 1) % lines.length]}</p>
            <button
              type="button"
              onClick={() =>
                setTalk((n) => (n % lines.length === 0 ? 0 : n + 1))
              }
            >
              {talk % lines.length === 0 ? "Bye!" : "Next"}
            </button>
          </div>
        )}
        {card && !talk && !picking && (
          <div className={styles.card} role="status">
            <strong>{card.name}</strong>
            <p>{card.blurb}</p>
            <button type="button" onClick={() => setCard(null)}>
              Nice
            </button>
          </div>
        )}
      </div>
      <p className={styles.credit}>
        Map data ©{" "}
        <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>{" "}
        contributors
      </p>
    </section>
  );
}
