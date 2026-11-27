"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  advance,
  cells,
  HEIGHT,
  landing,
  newGame,
  shapes,
  WIDTH,
} from "./game";
import type { Game, Kind, Move } from "./game";
import keys from "../keys.module.css";
import styles from "./blocks.module.css";

const kinds = Object.keys(shapes) as Kind[];
const colors: Record<Kind, string> = {
  I: "#e8bc72",
  O: "#e0a450",
  T: "#cd846a",
  L: "#c96b44",
  J: "#aaa5b5",
  S: "#b39287",
  Z: "#f1ddae",
};
const readyStack: [Kind, number, number][] = [
  ["O", 0, 18],
  ["J", 2, 18],
  ["I", 5, 19],
  ["S", 5, 17],
];
// The phone keypad: arrows in a cross, 5 in the middle drops the piece.
const pad: { action: Move; label: string; place: string; glyph: string }[] = [
  { action: "rotate", label: "Rotate", place: "up", glyph: "↻" },
  { action: "left", label: "Move left", place: "left", glyph: "◀" },
  { action: "drop", label: "Hard drop", place: "centre", glyph: "5" },
  { action: "right", label: "Move right", place: "right", glyph: "▶" },
  { action: "down", label: "Move down", place: "down", glyph: "▼" },
];
const keyMap: Record<string, Move> = {
  ArrowLeft: "left",
  ArrowRight: "right",
  ArrowUp: "rotate",
  ArrowDown: "down",
  " ": "drop",
  "4": "left",
  "6": "right",
  "2": "rotate",
  "8": "down",
  "5": "drop",
};
// Every five rows is a new level, and each level falls faster.
const levelOf = (lines: number) => Math.floor(lines / 5) + 1;
const fallMs = (lines: number) =>
  Math.max(110, 650 - (levelOf(lines) - 1) * 60);
const randomKind = () => kinds[Math.floor(Math.random() * kinds.length)];

function tile(x: number, y: number, kind: Kind) {
  return (
    <g key={x + "," + y} transform={`translate(${x * 10} ${y * 10})`}>
      <rect x=".4" y=".4" width="9.2" height="9.2" fill={colors[kind]} />
      <path
        d="M1.8 7.5V1.8h5.8"
        stroke="#fff0c8"
        strokeOpacity=".57"
        fill="none"
        strokeWidth=".7"
      />
      <path
        d="M8.3 2.3v6H2.6"
        stroke="#412f35"
        strokeOpacity=".6"
        fill="none"
        strokeWidth=".7"
      />
    </g>
  );
}

export function BlocksGame() {
  const [game, setGame] = useState<Game | null>(null);
  const field = useRef<HTMLDivElement>(null);
  const section = useRef<HTMLElement>(null);
  const playing = Boolean(game && !game.over);
  const speed = fallMs(game?.lines ?? 0);
  const restart = useCallback(() => {
    if (document.documentElement.dataset.power === "off") return;
    setGame(newGame(randomKind(), randomKind()));
    field.current?.focus({ preventScroll: true });
  }, []);
  const move = useCallback((action: Move) => {
    if (document.documentElement.dataset.power === "off") return;
    const next = randomKind();
    setGame((current) => current && advance(current, action, next));
  }, []);

  useEffect(() => {
    if (!playing) return;
    let timer: number | undefined;
    const root = document.documentElement;
    function syncTimer() {
      window.clearInterval(timer);
      if (!document.hidden && root.dataset.power !== "off") {
        timer = window.setInterval(() => move("down"), speed);
      }
    }
    const power = new MutationObserver(syncTimer);
    power.observe(root, { attributes: true, attributeFilter: ["data-power"] });
    document.addEventListener("visibilitychange", syncTimer);
    syncTimer();
    return () => {
      window.clearInterval(timer);
      power.disconnect();
      document.removeEventListener("visibilitychange", syncTimer);
    };
  }, [playing, move, speed]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey ||
        document.documentElement.dataset.power === "off"
      )
        return;
      const target = event.target;
      if (!(target instanceof HTMLElement)) return;
      if (
        target !== document.body &&
        target !== document.documentElement &&
        !section.current?.contains(target)
      )
        return;
      if (event.key === " " && target.closest("button")) return;
      if (event.key.toLowerCase() === "r" && !event.repeat) {
        event.preventDefault();
        restart();
      } else if (playing && keyMap[event.key]) {
        event.preventDefault();
        if (!["5", " "].includes(event.key) || !event.repeat)
          move(keyMap[event.key]);
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [playing, move, restart]);

  const ghost = game && !game.over ? landing(game) : null;
  return (
    <section
      ref={section}
      className={styles.game}
      aria-label="Falling Blocks game"
    >
      <div className={styles.cabinet}>
        <div
          className={styles.field}
          ref={field}
          tabIndex={-1}
          aria-label="Falling Blocks playfield"
        >
          <svg
            viewBox={`0 0 ${WIDTH * 10} ${HEIGHT * 10}`}
            role="img"
            aria-label="Block positions"
          >
            <defs>
              <pattern
                id="blocks-grid"
                width="10"
                height="10"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M10 0H0V10"
                  fill="none"
                  stroke="#3c4052"
                  strokeWidth=".45"
                />
              </pattern>
            </defs>
            <rect width="100" height="200" fill="url(#blocks-grid)" />
            {!game &&
              readyStack.map(([kind, x, y]) => (
                <g key={kind}>
                  {cells({ shape: shapes[kind], x, y }).map((cell) =>
                    tile(cell.x, cell.y, kind),
                  )}
                </g>
              ))}
            {game?.board.map((row, y) =>
              row.map((kind, x) => kind && tile(x, y, kind)),
            )}
            {ghost && (
              <g>
                {cells(ghost).map(({ x, y }) => (
                  <rect
                    key={x + "," + y}
                    x={x * 10 + 1}
                    y={y * 10 + 1}
                    width="8"
                    height="8"
                    fill="none"
                    stroke="#9b8a79"
                    strokeWidth=".7"
                  />
                ))}
              </g>
            )}
            {game && !game.over && (
              <g
                data-piece={game.piece.kind}
                data-x={game.piece.x}
                data-y={game.piece.y}
              >
                {cells(game.piece).map(({ x, y }) =>
                  tile(x, y, game.piece.kind),
                )}
              </g>
            )}
          </svg>
          {!playing && (
            <div className={styles.overlay}>
              <strong role="status">{game ? "Game over" : "Ready?"}</strong>
              <span>
                {game
                  ? `${game.lines} rows cleared`
                  : "Fill a row to clear it."}
              </span>
              <button type="button" onClick={restart}>
                {game ? "Play again" : "Start game"}
              </button>
            </div>
          )}
        </div>
        <div className={styles.panel}>
          <dl className={styles.stats}>
            <div>
              <dt>Score</dt>
              <dd>{String(game?.score ?? 0).padStart(5, "0")}</dd>
            </div>
            <div>
              <dt>Level</dt>
              <dd>{String(levelOf(game?.lines ?? 0)).padStart(2, "0")}</dd>
            </div>
            <div>
              <dt>Lines</dt>
              <dd>{String(game?.lines ?? 0).padStart(2, "0")}</dd>
            </div>
          </dl>
          <div className={styles.next}>
            <span>Next</span>
            <svg
              viewBox="0 0 50 29"
              aria-label={
                game
                  ? `Next piece ${game.next}`
                  : "Next piece appears when the game starts"
              }
              role="img"
            >
              {game &&
                cells({
                  shape: shapes[game.next],
                  x: (5 - shapes[game.next][0].length) / 2,
                  y: (2.9 - shapes[game.next].length) / 2,
                }).map(({ x, y }) => tile(x, y, game.next))}
            </svg>
          </div>
          {playing && (
            <button type="button" className={styles.restart} onClick={restart}>
              Restart
            </button>
          )}
        </div>
      </div>
      <div className={keys.pad} role="group" aria-label="Block controls">
        {pad.map(({ action, label, place, glyph }) => (
          <button
            type="button"
            key={action}
            className={keys[place]}
            disabled={!playing}
            aria-label={label}
            title={label}
            onClick={() => {
              move(action);
              field.current?.focus({ preventScroll: true });
            }}
          >
            {glyph}
          </button>
        ))}
      </div>
      <p className={styles.hint}>
        Arrows or 2 4 6 8 move and rotate. Space or 5 drops. R restarts.
      </p>
    </section>
  );
}
