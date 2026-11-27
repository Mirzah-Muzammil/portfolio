"use client";

import { useEffect, useRef, useState } from "react";
import keys from "../keys.module.css";
import { connect, liveIsGlobal, type Live, type Visitor } from "./live";
import { loadWorld, SCALE, type Place, type World } from "./world";
import styles from "./kannur.module.css";

// The pixel view: landscape on wide windows, portrait on phones.
const WIDE = { w: 320, h: 200 };
const TALL = { w: 240, h: 300 };
// Fast-forwarded: a kilometre on foot takes about 25 seconds.
const WALK = 40;
const BUS = 320;
const NEAR_STOP = 45;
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
const MIRZAH: Visitor = {
  id: "mirzah",
  name: "Mirzah",
  shirt: "#3d6fd8",
  x: 0,
  y: 0,
  riding: false,
};

type Ride = {
  to: Place;
  points: { x: number; y: number }[];
  length: number;
  done: number;
};
type Other = Visitor & { seen: number; said?: string; saidAt?: number };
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

// A little top-down person, 5 pixels wide.
function person(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  shirt: string,
  frame: number,
  hair = "#20160f",
) {
  const px = (dx: number, dy: number, w: number, h: number, c: string) => {
    ctx.fillStyle = c;
    ctx.fillRect(x + dx, y + dy, w, h);
  };
  px(-2, 3, 5, 2, "#0004");
  px(-1, -6, 3, 1, hair);
  px(-2, -5, 5, 1, hair);
  px(-1, -4, 3, 2, "#a8704a");
  px(-2, -2, 5, 3, shirt);
  px(-1, 1, 3, 1, "#2a3550");
  px(frame ? -1 : 0, 2, 1, 1, "#2a3550");
  px(frame ? 1 : 0, 2, 1, 1, "#2a3550");
}

function bus(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  flat: boolean,
) {
  const [w, h] = flat ? [16, 8] : [8, 16];
  ctx.fillStyle = "#0005";
  ctx.fillRect(x - w / 2 + 1, y - h / 2 + 2, w, h);
  ctx.fillStyle = "#c8312a";
  ctx.fillRect(x - w / 2, y - h / 2, w, h);
  ctx.fillStyle = "#f2dfb0";
  if (flat) ctx.fillRect(x - w / 2, y - 1, w, 2);
  else ctx.fillRect(x - 1, y - h / 2, 2, h);
  ctx.fillStyle = "#1d2433";
  for (let i = 2; i < (flat ? w : h) - 2; i += 3)
    if (flat) {
      ctx.fillRect(x - w / 2 + i, y - h / 2 + 1, 2, 1);
      ctx.fillRect(x - w / 2 + i, y + h / 2 - 2, 2, 1);
    } else {
      ctx.fillRect(x - w / 2 + 1, y - h / 2 + i, 1, 2);
      ctx.fillRect(x + w / 2 - 2, y - h / 2 + i, 1, 2);
    }
}

// Names go on a sharper layer above the pixel map so they stay readable.
const SHARP = 3;
let fontPx = 17;
function label(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
) {
  ctx.font = `400 ${fontPx}px "Jersey 10", monospace`;
  const w = Math.ceil(ctx.measureText(text).width) + 8;
  const left = Math.round(x * SHARP - w / 2);
  const top = Math.round(y * SHARP) - fontPx;
  ctx.fillStyle = "#151824cc";
  ctx.fillRect(left, top, w, fontPx);
  ctx.fillStyle = "#fff1d0";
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
    (h / 2 - 14) / Math.max(1e-6, Math.abs(Math.sin(angle))),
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
  const canvas = useRef<HTMLCanvasElement>(null);
  const mini = useRef<HTMLCanvasElement>(null);
  const names = useRef<HTMLCanvasElement>(null);
  const world = useRef<World | null>(null);
  const me = useRef<Visitor | null>(null);
  const others = useRef(new Map<string, Other>());
  const live = useRef<Live | null>(null);
  const held = useRef(new Set<Dir>());
  const ride = useRef<Ride | null>(null);
  const visited = useRef(new Set<string>());
  const [ready, setReady] = useState(false);
  const [view, setView] = useState(WIDE);
  const target = useRef<Place | null>(null);
  const [started, setStarted] = useState(false);
  const [name, setName] = useState("");
  const [seen, setSeen] = useState<string[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const count = seen.length;
  const [prompt, setPrompt] = useState<{
    kind: "stop" | "mirzah";
    place?: Place;
  } | null>(null);
  const [card, setCard] = useState<Place | null>(null);
  const [picking, setPicking] = useState<Place | null>(null);
  const [riding, setRiding] = useState<{ to: string; left: number } | null>(
    null,
  );
  const [talk, setTalk] = useState(0);
  const [nearby, setNearby] = useState<string[]>([]);
  const [bubbles, setBubbles] = useState<
    { id: string; text: string; x: number; y: number }[]
  >([]);
  const [draft, setDraft] = useState("");
  const lastSaid = useRef(0);
  const mySaying = useRef("");

  useEffect(() => {
    let alive = true;
    visited.current = new Set(read<string[]>("kannur-visited", []));
    setSeen([...visited.current]);
    setName(read("kannur-name", ""));
    loadWorld().then((w) => {
      if (!alive) return;
      world.current = w;
      setPlaces(w.data.places);
      const spot = w.data.places.find((p) => p.id === "azhikkal")!;
      MIRZAH.x = spot.x + 30;
      MIRZAH.y = spot.y;
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, []);

  function start() {
    const w = world.current;
    if (!w) return;
    const clean =
      name.replace(/\s+/g, " ").trim().slice(0, 16) ||
      "Visitor " + Math.floor(Math.random() * 900 + 100);
    write("kannur-name", clean === name.trim() ? clean : "");
    // Off the train, at the bus stand beside Kannur Railway Station.
    const station = w.data.places.find((p) => p.id === "railway")!;
    const stand = w.node(station.stop!);
    me.current = {
      id: Math.random().toString(36).slice(2, 10),
      name: clean,
      shirt: SHIRTS[Math.floor(Math.random() * SHIRTS.length)],
      // A step or two apart, so two people arriving together don't overlap.
      x: stand.x + (Math.random() - 0.5) * 24,
      y: stand.y + (Math.random() - 0.5) * 24,
      riding: false,
    };
    setStarted(true);
    canvas.current?.parentElement?.focus({ preventScroll: true });
  }

  useEffect(() => {
    const box = canvas.current?.parentElement;
    if (!box) return;
    const fit = () => setView(box.clientWidth < 520 ? TALL : WIDE);
    const watch = new ResizeObserver(fit);
    watch.observe(box);
    fit();
    return () => watch.disconnect();
  }, []);

  // Live visitors: share where you are, hear who is near.
  useEffect(() => {
    if (!started) return;
    const channel = connect((message) => {
      if (message.type === "bye") {
        others.current.delete(message.id);
        return;
      }
      if (message.from.id === me.current?.id) return;
      const before = others.current.get(message.from.id);
      const next: Other = { ...before, ...message.from, seen: Date.now() };
      if (message.type === "chat") {
        const you = me.current!;
        if (Math.hypot(next.x - you.x, next.y - you.y) > EARSHOT) return;
        next.said = message.text.slice(0, 120);
        next.saidAt = Date.now();
      }
      others.current.set(message.from.id, next);
    });
    live.current = channel;
    const share = setInterval(() => {
      if (me.current) channel.send({ type: "pos", from: me.current });
    }, 250);
    const leave = () =>
      me.current && channel.send({ type: "bye", id: me.current.id });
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
    const overview = w.overview(90);
    const miniCtx = mini.current!.getContext("2d")!;
    mini.current!.width = overview.canvas.width;
    mini.current!.height = overview.canvas.height;
    const stops = w.data.places.filter((p) => p.stop !== undefined);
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

      // Move: on the bus along the road, or on foot over land.
      const trip = ride.current;
      if (trip) {
        trip.done = Math.min(trip.length, trip.done + BUS * dt);
        let left = trip.done;
        for (let i = 1; i < trip.points.length; i++) {
          const a = trip.points[i - 1];
          const b = trip.points[i];
          const seg = Math.hypot(b.x - a.x, b.y - a.y);
          if (left <= seg || i === trip.points.length - 1) {
            const t = seg ? Math.min(1, left / seg) : 1;
            you.x = a.x + (b.x - a.x) * t;
            you.y = a.y + (b.y - a.y) * t;
            break;
          }
          left -= seg;
        }
        if (trip.done >= trip.length) {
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
      const VIEW_W = ctx.canvas.width;
      const VIEW_H = ctx.canvas.height;
      // Names keep a readable size however large the view is shown.
      const shown = names.current!.clientWidth || VIEW_W * SHARP;
      fontPx = Math.round(
        Math.min(22, Math.max(13, (12 * VIEW_W * SHARP) / shown)),
      );
      text.clearRect(0, 0, VIEW_W * SHARP, VIEW_H * SHARP);
      const sx = (x: number) => Math.round(x / SCALE - left);
      const sy = (y: number) => Math.round(y / SCALE - top);
      for (const p of w.data.places) {
        const x = sx(p.x);
        const y = sy(p.y);
        if (x < -60 || y < -20 || x > VIEW_W + 60 || y > VIEW_H + 20) continue;
        const seen = visited.current.has(p.id);
        ctx.fillStyle = "#2a1d14";
        ctx.fillRect(x, y - 8, 1, 9);
        ctx.fillStyle = seen ? "#f2c14e" : "#e2553f";
        ctx.fillRect(x + 1, y - 8, 5, 4);
        label(text, p.name, x, y - 10);
      }
      for (const p of stops) {
        const n = w.node(p.stop!);
        const x = sx(n.x);
        const y = sy(n.y);
        if (x < -10 || y < -10 || x > VIEW_W + 10 || y > VIEW_H + 10) continue;
        ctx.fillStyle = "#2a2a33";
        ctx.fillRect(x, y - 7, 1, 8);
        ctx.fillStyle = "#2f6fc0";
        ctx.fillRect(x - 3, y - 11, 7, 5);
        ctx.fillStyle = "#fff";
        ctx.fillRect(x - 1, y - 10, 3, 3);
      }
      const t = now / 1000;
      person(
        ctx,
        sx(MIRZAH.x),
        sy(MIRZAH.y),
        MIRZAH.shirt,
        Math.floor(t * 1.5) % 2,
      );
      label(text, "Mirzah", sx(MIRZAH.x), sy(MIRZAH.y) - 8);
      const nowMs = Date.now();
      const near: string[] = [];
      const said: { id: string; text: string; x: number; y: number }[] = [];
      for (const [id, o] of others.current) {
        if (nowMs - o.seen > 5000) {
          others.current.delete(id);
          continue;
        }
        const x = sx(o.x);
        const y = sy(o.y);
        if (o.riding) bus(ctx, x, y, true);
        else person(ctx, x, y, o.shirt, Math.floor(t * 4) % 2);
        label(text, o.name, x, y - 8);
        if (
          !o.riding &&
          !you.riding &&
          Math.hypot(o.x - you.x, o.y - you.y) < EARSHOT
        )
          near.push(o.name);
        if (o.said && nowMs - (o.saidAt ?? 0) < 7000)
          said.push({ id, text: o.said, x: x / VIEW_W, y: (y - 12) / VIEW_H });
      }
      if (trip) {
        const next =
          trip.points.find(
            (p, i) => i > 0 && Math.hypot(p.x - you.x, p.y - you.y) > 4,
          ) ?? trip.points.at(-1)!;
        bus(
          ctx,
          sx(you.x),
          sy(you.y),
          Math.abs(next.x - you.x) >= Math.abs(next.y - you.y),
        );
      } else
        person(
          ctx,
          sx(you.x),
          sy(you.y),
          you.shirt,
          held.current.size ? Math.floor(walkPhase) % 2 : 0,
        );
      if (me.current && nowMs - lastSaid.current < 7000 && mySaying.current)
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

      // Minimap: the whole district with you on it.
      miniCtx.drawImage(overview.canvas, 0, 0);
      miniCtx.fillStyle = "#f2c14e";
      for (const p of stops)
        miniCtx.fillRect(
          Math.round(p.x * overview.k),
          Math.round(p.y * overview.k),
          1,
          1,
        );
      miniCtx.fillStyle = "#fff";
      for (const o of others.current.values())
        miniCtx.fillRect(
          Math.round(o.x * overview.k) - 1,
          Math.round(o.y * overview.k) - 1,
          2,
          2,
        );
      miniCtx.fillStyle = "#ff4d3d";
      miniCtx.fillRect(
        Math.round(you.x * overview.k) - 1,
        Math.round(you.y * overview.k) - 1,
        3,
        3,
      );

      // What is around you, a few times a second.
      if (now - lastUi < 150) return;
      lastUi = now;
      if (trip) {
        setRiding({ to: trip.to.name, left: (trip.length - trip.done) / 1000 });
        setPrompt(null);
      } else {
        const stop = stops.find((p) => {
          const n = w.node(p.stop!);
          return Math.hypot(n.x - you.x, n.y - you.y) < NEAR_STOP;
        });
        const mirzah =
          Math.hypot(MIRZAH.x - you.x, MIRZAH.y - you.y) < NEAR_TALK;
        setPrompt(
          mirzah
            ? { kind: "mirzah" }
            : stop
              ? { kind: "stop", place: stop }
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
      }
      setNearby((before) => (before.join() === near.join() ? before : near));
      setBubbles(said);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [started]);

  function say() {
    const text = draft.replace(/\s+/g, " ").trim().slice(0, 120);
    if (!text || !me.current || Date.now() - lastSaid.current < 1000) return;
    lastSaid.current = Date.now();
    mySaying.current = text;
    live.current?.send({ type: "chat", from: me.current, text });
    setDraft("");
  }

  function interact() {
    if (!started || ride.current) return;
    if (prompt?.kind === "mirzah") setTalk((n) => n + 1);
    else if (prompt?.kind === "stop") setPicking(prompt.place!);
  }

  function board(to: Place) {
    const w = world.current!;
    const from = picking!;
    const path = w.route(from.stop!, to.stop!);
    setPicking(null);
    if (!path) return;
    ride.current = { to, points: path.points, length: path.length, done: 0 };
    target.current = to;
    me.current!.riding = true;
    setRiding({ to: to.name, left: path.length / 1000 });
    canvas.current?.parentElement?.focus({ preventScroll: true });
  }

  const stops = places.filter((p) => p.stop !== undefined);
  const total = places.length || 19;
  const lines = [
    "Hey, you made it to Azhikkal! This is where the Valapattanam river meets the sea.",
    "The lighthouse up the beach guards the river mouth. Walk over, it's close.",
    `You've found ${count} of ${total} places. Thalassery's fort is worth the bus ride.`,
    "Thanks for visiting. If someone else is walking around, say hi to them!",
  ];

  return (
    <section aria-label="Kannur Trip" className={styles.game}>
      <div
        className={styles.view}
        tabIndex={0}
        aria-label="Kannur map. Arrow keys or WASD to walk, 5 or E to use."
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
        <canvas
          ref={names}
          width={view.w * SHARP}
          height={view.h * SHARP}
          className={styles.names}
          aria-hidden="true"
        />
        <canvas
          ref={canvas}
          width={view.w}
          height={view.h}
          style={{ aspectRatio: view.w + " / " + view.h }}
          className={styles.canvas}
        />
        {started && (
          <>
            <div className={styles.hud}>
              <span aria-label={`Places visited: ${count} of ${total}`}>
                Places <b>{count}</b>/{total}
              </span>
              <span>
                {nearby.length
                  ? nearby.length + " nearby"
                  : liveIsGlobal
                    ? "Live"
                    : "Live in this browser"}
              </span>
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
            {riding && (
              <div className={styles.banner} role="status">
                On the bus to {riding.to} · {riding.left.toFixed(1)} km
                <button
                  type="button"
                  onClick={() =>
                    ride.current && (ride.current.done = ride.current.length)
                  }
                >
                  Skip ride ▸▸
                </button>
              </div>
            )}
            {!riding && prompt && (
              <div className={styles.banner} role="status">
                {prompt.kind === "mirzah"
                  ? "Mirzah is here. Press 5 to talk."
                  : `Bus stop: ${prompt.place!.name}. Press 5 to take a bus.`}
              </div>
            )}
          </>
        )}
        {!started && (
          <div className={styles.intro}>
            <strong>A trip around Kannur</strong>
            <span>
              Step off the train at Kannur, take the buses along the real roads,
              and find all {total} places. Mirzah is waiting at Azhikkal beach.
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
              {ready ? "Start at Kannur Railway Station" : "Loading the map…"}
            </button>
          </div>
        )}
        {picking && (
          <div className={styles.panel} role="dialog" aria-label="Choose a bus">
            <strong>Buses from {picking.name}</strong>
            <ul>
              {stops
                .filter((p) => p.id !== picking.id)
                .map((p) => (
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

      {started && (
        <form
          className={styles.chat}
          onSubmit={(e) => {
            e.preventDefault();
            say();
          }}
        >
          <input
            value={draft}
            maxLength={120}
            disabled={!nearby.length}
            aria-label="Say something to visitors nearby"
            placeholder={
              nearby.length
                ? "Say hi to " + nearby.join(", ")
                : "Walk up to another visitor to chat"
            }
            onChange={(e) => setDraft(e.target.value)}
          />
          <button type="submit" disabled={!nearby.length || !draft.trim()}>
            Say
          </button>
        </form>
      )}

      <div className={keys.pad} role="group" aria-label="Walking keys">
        {(["up", "left", "right", "down"] as Dir[]).map((d) => (
          <button
            key={d}
            type="button"
            className={keys[d]}
            aria-label={"Walk " + d}
            disabled={!started}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              held.current.add(d);
            }}
            onPointerUp={() => held.current.delete(d)}
            onPointerCancel={() => held.current.delete(d)}
            onLostPointerCapture={() => held.current.delete(d)}
          >
            {{ up: "▲", down: "▼", left: "◀", right: "▶" }[d]}
          </button>
        ))}
        <button
          type="button"
          className={keys.centre}
          aria-label="Use"
          disabled={!started}
          onClick={interact}
        >
          5
        </button>
      </div>
      <p className={styles.credit}>
        Map data ©{" "}
        <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>{" "}
        contributors
      </p>
    </section>
  );
}
