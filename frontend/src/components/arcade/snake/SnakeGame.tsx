"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import {
  columns,
  newGame,
  rows,
  step,
  tickMs,
  turn,
  type Direction,
} from "./game";
import styles from "./SnakeGame.module.css";

const keys: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
};
const controls = [
  ["left", "←"],
  ["up", "↑"],
  ["down", "↓"],
  ["right", "→"],
] as const;

export function SnakeGame() {
  const [game, setGame] = useState(() => newGame());
  const board = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (game.phase !== "playing") return;
    let timer: number | undefined;
    const syncPower = () => {
      window.clearInterval(timer);
      if (document.documentElement.dataset.power === "off") return;
      timer = window.setInterval(() => {
        const random = Math.random();
        setGame((current) => step(current, random));
      }, tickMs);
    };
    syncPower();
    const observer = new MutationObserver(syncPower);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-power"],
    });
    return () => {
      window.clearInterval(timer);
      observer.disconnect();
    };
  }, [game.phase]);

  function start() {
    if (document.documentElement.dataset.power === "off") return;
    setGame(newGame("playing"));
    board.current?.focus({ preventScroll: true });
  }

  function steer(direction: Direction) {
    if (document.documentElement.dataset.power !== "off")
      setGame((current) => turn(current, direction));
  }

  function handleKey(event: KeyboardEvent<HTMLElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const direction = keys[event.key];
    if (direction && game.phase === "playing") {
      event.preventDefault();
      steer(direction);
    } else if (
      event.target === board.current &&
      game.phase !== "playing" &&
      ["Enter", " "].includes(event.key)
    ) {
      event.preventDefault();
      start();
    }
  }

  const finished = game.phase === "over" || game.phase === "won";
  return (
    <section
      aria-label="Snake game"
      className={styles.game}
      onKeyDown={handleKey}
    >
      <div className={styles.hud}>
        <span className={styles.score}>
          Score <strong>{String(game.score).padStart(3, "0")}</strong>
        </span>
        {game.phase !== "playing" && (
          <button className={styles.start} type="button" onClick={start}>
            {finished ? "Play again" : "Start game"} ▸
          </button>
        )}
      </div>
      <div
        className={styles.board}
        ref={board}
        tabIndex={0}
        aria-label="Snake board"
        aria-describedby="snake-controls"
      >
        <svg
          role="img"
          aria-label="Snake and food"
          viewBox={`0 0 ${columns * 10} ${rows * 10}`}
          shapeRendering="crispEdges"
        >
          <defs>
            <pattern
              id="snake-grid"
              width="10"
              height="10"
              patternUnits="userSpaceOnUse"
            >
              <rect width="1" height="1" fill="#4c4244" />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#snake-grid)" />
          {game.food && (
            <g
              transform={`translate(${game.food.x * 10} ${game.food.y * 10})`}
              fill="#ff9b69"
            >
              <path d="M4 1h2v2h2v2h1v2H7v2H3V7H1V5h1V3h2z" />
              <rect x="3" y="3" width="2" height="2" fill="#ffe2ab" />
            </g>
          )}
          {game.snake.map(({ x, y }, index) => (
            <rect
              key={`${x}-${y}`}
              x={x * 10 + 1}
              y={y * 10 + 1}
              width="8"
              height="8"
              fill={index === 0 ? "#fff0cc" : "#deb572"}
            />
          ))}
        </svg>
        {finished && (
          <span role="status" className={styles.message}>
            {game.phase === "won" ? "Board cleared!" : "Game over"}
          </span>
        )}
      </div>
      <div className={styles.footer}>
        <p id="snake-controls">Arrow keys or WASD to steer. Eat the fruit.</p>
        <div
          className={styles.pad}
          role="group"
          aria-label="Direction controls"
        >
          {controls.map(([direction, icon]) => (
            <button
              key={direction}
              type="button"
              disabled={game.phase !== "playing"}
              aria-label={`Move ${direction}`}
              onClick={() => steer(direction)}
            >
              {icon}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
