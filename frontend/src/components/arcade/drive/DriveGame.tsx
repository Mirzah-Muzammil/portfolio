"use client";

import { useEffect, useReducer, useRef } from "react";
import { paintRoad, trafficLanes } from "./track";
import styles from "./drive.module.css";

type State = {
  mode: "ready" | "driving" | "paused" | "crashed";
  lane: number;
  passed: number;
  approach: number;
  travel: number;
};
const messages = {
  ready: "Ready to roll",
  driving: "On the road",
  paused: "Paused",
  crashed: "Crash!",
};
const laneNames = ["left", "middle", "right"];
type Action = "start" | "pause" | "tick" | "left" | "right";
const initial: State = {
  mode: "ready",
  lane: 1,
  passed: 0,
  approach: 0.5,
  travel: 0,
};
const trafficLane = (passed: number) =>
  trafficLanes[passed % trafficLanes.length];

function update(state: State, action: Action): State {
  if (action === "start") {
    return state.mode === "paused"
      ? { ...state, mode: "driving" }
      : { ...initial, mode: "driving", approach: 0.16 };
  }
  if (state.mode !== "driving") return state;
  if (action === "pause") return { ...state, mode: "paused" };
  const step = 0.015 + Math.min(state.passed, 18) * 0.0008;
  const approach = action === "tick" ? state.approach + step : state.approach;
  const travel = action === "tick" ? state.travel + step * 14 : state.travel;
  const lane = Math.max(
    0,
    Math.min(
      2,
      state.lane + (action === "left" ? -1 : action === "right" ? 1 : 0),
    ),
  );
  if (
    lane === trafficLane(state.passed) &&
    approach >= 0.84 &&
    approach < 1.04
  ) {
    return { ...state, mode: "crashed", lane, approach, travel };
  }
  if (approach >= 1.08)
    return { ...state, lane, approach: 0.16, travel, passed: state.passed + 1 };
  return { ...state, lane, approach, travel };
}

export function DriveGame() {
  const [state, dispatch] = useReducer(update, initial);
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<HTMLDivElement>(null);
  const driving = state.mode === "driving";

  useEffect(() => {
    if (canvas.current)
      paintRoad(
        canvas.current,
        state.lane,
        trafficLane(state.passed),
        state.approach,
        state.travel,
      );
  }, [state]);

  useEffect(() => {
    if (!driving) return;
    const root = document.documentElement;
    function checkPower() {
      if (root.dataset.power === "off" || document.hidden) dispatch("pause");
    }
    const observer = new MutationObserver(checkPower);
    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-power"],
    });
    document.addEventListener("visibilitychange", checkPower);
    const clock = window.setInterval(() => {
      if (root.dataset.power === "off" || document.hidden) dispatch("pause");
      else dispatch("tick");
    }, 40);
    checkPower();
    return () => {
      window.clearInterval(clock);
      observer.disconnect();
      document.removeEventListener("visibilitychange", checkPower);
    };
  }, [driving]);

  const start = () => {
    if (document.documentElement.dataset.power === "off") return;
    game.current?.focus({ preventScroll: true });
    dispatch("start");
  };

  return (
    <div
      ref={game}
      className={styles.game}
      tabIndex={-1}
      role="group"
      aria-label="Driving controls"
      onKeyDown={(event) => {
        if (!driving || event.altKey || event.ctrlKey || event.metaKey) return;
        if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
          event.preventDefault();
          if (!event.repeat)
            dispatch(event.key === "ArrowLeft" ? "left" : "right");
        }
      }}
    >
      <div className={styles.scene}>
        <canvas
          ref={canvas}
          width={320}
          height={160}
          role="img"
          aria-label={`Your amber car is in the ${laneNames[state.lane]} lane. Traffic is in the ${laneNames[trafficLane(state.passed)]} lane.`}
        />
        <span
          className={styles.counter}
          aria-label={`Cars passed: ${state.passed}`}
        >
          Passed <b>{String(state.passed).padStart(2, "0")}</b>
        </span>
      </div>
      <div className={styles.console}>
        <div className={styles.readout}>
          <strong role="status">{messages[state.mode]}</strong>
          <span>Use ← → or tap to dodge.</span>
        </div>
        <div className={styles.controls}>
          {!driving && (
            <button type="button" className={styles.start} onClick={start}>
              {state.mode === "crashed"
                ? "Try again"
                : state.mode === "paused"
                  ? "Resume"
                  : "Start drive"}
            </button>
          )}
          <button
            type="button"
            aria-label="Steer left"
            disabled={!driving}
            onClick={() => dispatch("left")}
          >
            ←
          </button>
          <button
            type="button"
            aria-label="Steer right"
            disabled={!driving}
            onClick={() => dispatch("right")}
          >
            →
          </button>
        </div>
      </div>
    </div>
  );
}
