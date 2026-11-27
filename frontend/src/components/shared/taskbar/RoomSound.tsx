"use client";

import { useEffect, useRef, useState } from "react";

import {
  readPreferences,
  roomTime,
  watchPreferences,
} from "@/lib/tv-preferences";

export function RoomSound() {
  const audio = useRef<HTMLAudioElement>(null);
  const level = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const enabled = useRef(false);
  const [on, setOn] = useState(false);
  const [hint, setHint] = useState(false);
  function play(value: boolean, seconds: number) {
    const player = audio.current;
    if (!player) return;
    clearInterval(level.current);
    enabled.current = value;
    setOn(value);
    if (value)
      void player.play().catch((error: Error) => {
        if (error.name === "AbortError") return;
        enabled.current = false;
        setOn(false);
      });
    const start = player.volume;
    const target = value ? 0.2205 : 0;
    const began = performance.now();
    level.current = setInterval(() => {
      const part = Math.min(1, (performance.now() - began) / (seconds * 1000));
      player.volume = start + (target - start) * part;
      if (part === 1) {
        clearInterval(level.current);
        if (!value) player.pause();
      }
    }, 40);
  }
  useEffect(() => {
    if (audio.current) audio.current.volume = 0;
    let timeout: ReturnType<typeof setTimeout>;
    const first = (event: Event) => {
      if (
        event instanceof KeyboardEvent &&
        ["Tab", "Escape"].includes(event.key)
      )
        return;
      detach();
      if (
        (event.target as HTMLElement)?.closest(".sound") ||
        localStorage.getItem("afternoon-sound") === "off"
      )
        return;
      play(true, 6);
      setHint(true);
      timeout = setTimeout(() => setHint(false), 4200);
    };
    function detach() {
      window.removeEventListener("pointerdown", first);
      window.removeEventListener("keydown", first);
    }
    function syncRoom() {
      const time = roomTime(readPreferences().time);
      const period = time >= "06:00" && time < "18:00" ? "day" : "night";
      document.documentElement.dataset.light = period;
      const player = audio.current;
      const src =
        period === "day" ? "/audio/afternoon.mp3" : "/audio/night.mp3";
      if (!player || player.getAttribute("src") === src) return;
      player.src = src;
      if (enabled.current && !document.hidden) {
        player.volume = 0;
        play(true, 1.5);
      }
    }
    syncRoom();
    const unsubscribe = watchPreferences(syncRoom);
    const clock = setInterval(syncRoom, 60000);
    function visibility() {
      syncRoom();
      if (document.hidden) audio.current?.pause();
      else if (enabled.current)
        void audio.current?.play().catch(() => setOn(false));
    }
    window.addEventListener("pointerdown", first);
    window.addEventListener("keydown", first);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      detach();
      unsubscribe();
      clearInterval(clock);
      clearTimeout(timeout);
      clearInterval(level.current);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  return (
    <>
      <audio ref={audio} loop preload="none" />
      <button
        className="keycap sound"
        type="button"
        aria-label={on ? "Sound on" : "Sound off"}
        aria-pressed={on}
        onClick={() => {
          localStorage.setItem("afternoon-sound", on ? "off" : "on");
          setHint(false);
          play(!on, on ? 0.8 : 1.5);
        }}
      >
        <span
          className="pin-icon"
          style={{
            backgroundImage: `url(/icons/sound-${on ? "on" : "off"}.svg)`,
          }}
        />
        <span className={`pin-tip ${hint ? "visible" : ""}`}>
          {hint
            ? "Sound on. The speaker turns it off."
            : on
              ? "Sound on"
              : "Sound off"}
        </span>
      </button>
    </>
  );
}
