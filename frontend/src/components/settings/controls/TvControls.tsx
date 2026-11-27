"use client";

import { useEffect, useState } from "react";
import type { TvSettings } from "@/lib/api/tv-settings";
import {
  readPreferences,
  savePreferences,
  watchPreferences,
} from "@/lib/tv-preferences";
import styles from "./controls.module.css";

export function TvControls({ defaults }: { defaults: TvSettings }) {
  const [settings, setSettings] = useState(defaults);
  useEffect(() => {
    const update = () => setSettings(readPreferences());
    const initial = setTimeout(update, 0);
    const stop = watchPreferences(update);
    return () => {
      clearTimeout(initial);
      stop();
    };
  }, []);
  function change(partial: Partial<TvSettings>) {
    savePreferences({ ...readPreferences(), ...partial });
  }
  return (
    <article className={styles.settings}>
      <h1>TV settings</h1>
      <fieldset>
        <legend>Room time</legend>
        <p>The clock sets the light and sound in the room.</p>
        <div className={styles.presets}>
          <button
            type="button"
            aria-pressed={settings.time === null}
            onClick={() => change({ time: null })}
          >
            Device time
          </button>
          <button
            type="button"
            aria-pressed={settings.time === "12:00"}
            onClick={() => change({ time: "12:00" })}
          >
            Day · 12:00
          </button>
          <button
            type="button"
            aria-pressed={settings.time === "22:00"}
            onClick={() => change({ time: "22:00" })}
          >
            Night · 22:00
          </button>
        </div>
        <label className={styles.row}>
          Manual time
          <input
            type="time"
            value={settings.time ?? ""}
            onChange={(e) => change({ time: e.target.value || null })}
          />
        </label>
      </fieldset>
      <fieldset>
        <legend>Picture</legend>
        <label className={styles.row}>
          Brightness <span>{settings.brightness}%</span>
          <input
            type="range"
            min="60"
            max="120"
            step="5"
            value={settings.brightness}
            onChange={(e) => change({ brightness: Number(e.target.value) })}
          />
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={settings.scanlines}
            onChange={(e) => change({ scanlines: e.target.checked })}
          />{" "}
          Show scanlines
        </label>
      </fieldset>
      <button
        className="action"
        type="button"
        onClick={() => savePreferences(defaults)}
      >
        Restore defaults
      </button>
    </article>
  );
}
