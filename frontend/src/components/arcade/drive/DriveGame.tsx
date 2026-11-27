"use client";

import { useEffect, useReducer, useRef } from "react";
import keys from "../keys.module.css";
import { paintRoad, trafficLanes } from "./track";
import styles from "./drive.module.css";

type State = {
  mode: "ready" | "driving" | "paused" | "crashed";
  lane: number;
  passed: number;
  approach: number;
  travel: number;
  // Metres driven: the further you go, the faster the road comes at you.
  distance: number;
  // Nitro in the tank, 0 to 3 charges, and ticks of boost left.
  nitro: number;
  boost: number;
};
const messages = {
  ready: "Ready to roll",
  driving: "On the road",
  paused: "Paused",
  crashed: "Crash!",
};
const laneNames = ["left", "middle", "right"];
type Action = "start" | "pause" | "tick" | "left" | "right" | "nitro";
const TICK = 40;
const BOOST_TICKS = 30;
const initial: State = {
  mode: "ready",
  lane: 1,
  passed: 0,
  approach: 0.5,
  travel: 0,
  distance: 0,
  nitro: 3,
  boost: 0,
};
const trafficLane = (passed: number) =>
  trafficLanes[passed % trafficLanes.length];

// 80 km/h at the start, a little faster every 25 m, up to 240.
const cruise = (distance: number) => Math.min(240, 80 + distance / 25);
const speedOf = (state: State) =>
  cruise(state.distance) * (state.boost > 0 ? 1.7 : 1);

function update(state: State, action: Action): State {
  if (action === "start") {
    return state.mode === "paused"
      ? { ...state, mode: "driving" }
      : { ...initial, mode: "driving", approach: 0.16 };
  }
  if (state.mode !== "driving") return state;
  if (action === "pause") return { ...state, mode: "paused" };
  if (action === "nitro")
    return state.nitro >= 1 && state.boost === 0
      ? { ...state, nitro: state.nitro - 1, boost: BOOST_TICKS }
      : state;
  const tick = action === "tick";
  const speed = speedOf(state);
  const step = (0.015 * speed) / 80;
  const approach = tick ? state.approach + step : state.approach;
  const travel = tick ? state.travel + step * 14 : state.travel;
  const distance = tick
    ? state.distance + (speed / 3.6) * (TICK / 1000)
    : state.distance;
  const boost = tick ? Math.max(0, state.boost - 1) : state.boost;
  // A charge refills about every ten seconds.
  const nitro = tick ? Math.min(3, state.nitro + 0.004) : state.nitro;
  const lane = Math.max(
    0,
    Math.min(
      2,
      state.lane + (action === "left" ? -1 : action === "right" ? 1 : 0),
    ),
  );
  const next = { ...state, lane, approach, travel, distance, boost, nitro };
  if (
    lane === trafficLane(state.passed) &&
    approach >= 0.84 &&
    approach < 1.04
  ) {
    return { ...next, mode: "crashed", boost: 0 };
  }
  if (approach >= 1.08)
    return { ...next, approach: 0.16, passed: state.passed + 1 };
  return next;
}

export function DriveGame() {
  const [state, dispatch] = useReducer(update, initial);
  const canvas = useRef<HTMLCanvasElement>(null);
  const game = useRef<HTMLDivElement>(null);
  const driving = state.mode === "driving";
  const charges = Math.floor(state.nitro);

  useEffect(() => {
    if (canvas.current)
      paintRoad(
        canvas.current,
        state.lane,
        trafficLane(state.passed),
        state.approach,
        state.travel,
        state.passed,
        state.boost > 0,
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
    }, TICK);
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
        if (event.altKey || event.ctrlKey || event.metaKey) return;
        const key = event.key.toLowerCase();
        if (!driving) {
          if (key === "5" || key === "enter") {
            event.preventDefault();
            start();
          }
          return;
        }
        const action = (
          {
            arrowleft: "left",
            a: "left",
            "4": "left",
            arrowright: "right",
            d: "right",
            "6": "right",
            arrowup: "nitro",
            w: "nitro",
            "2": "nitro",
            n: "nitro",
            " ": "nitro",
            "5": "pause",
          } as Record<string, Action>
        )[key];
        if (!action) return;
        event.preventDefault();
        if (!event.repeat) dispatch(action);
      }}
    >
      <div className={styles.scene} data-boost={state.boost > 0}>
        <canvas
          ref={canvas}
          width={320}
          height={160}
          role="img"
          aria-label={`Your red car is in the ${laneNames[state.lane]} lane. Traffic is in the ${laneNames[trafficLane(state.passed)]} lane.`}
        />
        <span
          className={styles.counter}
          aria-label={`Cars passed: ${state.passed}`}
        >
          Passed <b>{String(state.passed).padStart(2, "0")}</b>
        </span>
        <span className={styles.speed}>
          <span>
            <b>{Math.round(speedOf(state))}</b> km/h
          </span>
          <small>{(state.distance / 1000).toFixed(2)} km</small>
        </span>
        <span
          className={styles.tank}
          role="meter"
          aria-label="Nitro"
          aria-valuemin={0}
          aria-valuemax={3}
          aria-valuenow={charges}
        >
          NOS
          {[0, 1, 2].map((i) => (
            <i
              key={i}
              style={
                {
                  "--fill": Math.max(0, Math.min(1, state.nitro - i)),
                } as React.CSSProperties
              }
            />
          ))}
        </span>
      </div>
      <div className={styles.console}>
        <div className={styles.readout}>
          <strong role="status">{messages[state.mode]}</strong>
          <span>
            ◀ ▶ to dodge, ▲ for nitro. It gets faster the further you go.
          </span>
          {!driving && (
            <button type="button" className={styles.start} onClick={start}>
              {state.mode === "crashed"
                ? "Try again"
                : state.mode === "paused"
                  ? "Resume"
                  : "Start drive"}
            </button>
          )}
        </div>
        <div
          className={`${keys.pad} ${keys.short}`}
          role="group"
          aria-label="Driving keys"
        >
          <button
            type="button"
            className={keys.up}
            aria-label="Nitro"
            disabled={!driving || charges < 1 || state.boost > 0}
            onClick={() => dispatch("nitro")}
          >
            ▲
          </button>
          <button
            type="button"
            className={keys.left}
            aria-label="Steer left"
            disabled={!driving}
            onClick={() => dispatch("left")}
          >
            ◀
          </button>
          <button
            type="button"
            className={keys.centre}
            aria-label={driving ? "Pause" : "Go"}
            tabIndex={-1}
            onClick={() => (driving ? dispatch("pause") : start())}
          >
            5
          </button>
          <button
            type="button"
            className={keys.right}
            aria-label="Steer right"
            disabled={!driving}
            onClick={() => dispatch("right")}
          >
            ▶
          </button>
        </div>
      </div>
    </div>
  );
}
