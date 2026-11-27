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
import keys from "../keys.module.css";
import styles from "./SnakeGame.module.css";

// Arrow keys, WASD, or the number keys of an old phone keypad.
const keyMap: Record<string, Direction> = {
  ArrowUp: "up",
  ArrowDown: "down",
  ArrowLeft: "left",
  ArrowRight: "right",
  w: "up",
  s: "down",
  a: "left",
  d: "right",
  "2": "up",
  "8": "down",
  "4": "left",
  "6": "right",
};
const pad = [
  ["up", "▲"],
  ["left", "◀"],
  ["right", "▶"],
  ["down", "▼"],
] as const;
const ink = "#1c2410";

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
    const direction = keyMap[event.key];
    if (direction && game.phase === "playing") {
      event.preventDefault();
      steer(direction);
    } else if (
      (event.target === board.current || event.key === "5") &&
      game.phase !== "playing" &&
      ["Enter", " ", "5"].includes(event.key)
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
      <div className={styles.handset}>
        <span className={styles.speaker} aria-hidden="true" />
        <div className={styles.lcd}>
          <div className={styles.hud}>
            <span className={styles.score}>
              <span className={styles.hidden}>Score </span>
              <strong>{String(game.score).padStart(3, "0")}</strong>
            </span>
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
              viewBox={`-1 -1 ${columns * 10 + 2} ${rows * 10 + 2}`}
              shapeRendering="crispEdges"
            >
              <rect
                x="-0.5"
                y="-0.5"
                width={columns * 10 + 1}
                height={rows * 10 + 1}
                fill="none"
                stroke={ink}
              />
              {game.food && (
                <g
                  transform={`translate(${game.food.x * 10} ${game.food.y * 10})`}
                  fill={ink}
                >
                  <path d="M4 1h2v2h2v2h1v1H8v2H6v1H4V8H2V6H1V5h1V3h2z" />
                </g>
              )}
              {game.snake.map(({ x, y }, index) => {
                // Each segment is a block of LCD dots, bridged to the next one
                // so the body reads as one chunky line.
                const next = game.snake[index + 1];
                return (
                  <g key={`${x}-${y}`} fill={ink}>
                    <rect x={x * 10 + 1} y={y * 10 + 1} width="8" height="8" />
                    {next && (
                      <rect
                        x={Math.min(x, next.x) * 10 + 1}
                        y={Math.min(y, next.y) * 10 + 1}
                        width={x === next.x ? 8 : 18}
                        height={y === next.y ? 8 : 18}
                      />
                    )}
                    {index === 0 && (
                      <rect
                        x={x * 10 + 5}
                        y={y * 10 + 3}
                        width="2"
                        height="2"
                        className={styles.eye}
                      />
                    )}
                  </g>
                );
              })}
            </svg>
            {finished && (
              <span role="status" className={styles.message}>
                {game.phase === "won" ? "Board cleared!" : "Game over"}
              </span>
            )}
            {game.phase === "ready" && (
              <span className={styles.message} aria-hidden="true">
                Snake
              </span>
            )}
          </div>
        </div>
        <div className={styles.softkeys}>
          <button
            className={styles.softkey}
            type="button"
            disabled={game.phase === "playing"}
            onClick={start}
          >
            {finished ? "Play again" : "Start game"}
          </button>
        </div>
        <div className={keys.pad} role="group" aria-label="Direction controls">
          {pad.map(([direction, icon]) => (
            <button
              key={direction}
              type="button"
              className={keys[direction]}
              disabled={game.phase !== "playing"}
              aria-label={`Move ${direction}`}
              onClick={() => steer(direction)}
            >
              {icon}
            </button>
          ))}
          <button
            type="button"
            className={keys.centre}
            aria-label="Start"
            tabIndex={-1}
            disabled={game.phase === "playing"}
            onClick={start}
          >
            5
          </button>
        </div>
      </div>
      <p id="snake-controls" className={styles.help}>
        Arrows, WASD or 2 4 6 8 to steer. 5 starts.
      </p>
    </section>
  );
}
