"use client";

import { useCallback, useEffect, useRef, useState } from "react";

type Camera = "room" | "close" | "portrait" | "group";

export function MonitorControls() {
  const [on, setOn] = useState(true);
  const [view, setView] = useState<Camera>("room");
  const intro = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const arrival = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const screenPower = useCallback((power: boolean) => {
    document.documentElement.dataset.power = power ? "on" : "off";
    const desktop = document.querySelector<HTMLElement>(".screen-content");
    if (desktop) desktop.inert = !power;
    setOn(power);
  }, []);
  const move = useCallback((next: Camera, automatic = false) => {
    clearTimeout(intro.current);
    clearTimeout(arrival.current);
    const root = document.documentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (automatic && !reduced) root.dataset.intro = "running";
    else delete root.dataset.intro;
    root.dataset.scene = "";
    root.dataset.camera = next;
    setView(next);
    if (next === "close") {
      const finish = () => {
        delete root.dataset.scene;
        delete root.dataset.intro;
      };
      if (reduced) finish();
      else arrival.current = setTimeout(finish, automatic ? 2400 : 950);
    }
  }, []);
  useEffect(() => {
    // The server renders the wide view so the first painted frame is the desk.
    let mounted = true;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const art = [
      "/crt/room-5504.webp",
      "/crt/room-light-5504.webp",
      "/portfolio/wall-portrait.webp",
      "/portfolio/wall-group.webp",
    ].map((src) => {
      const image = new Image();
      image.src = src;
      return image.decode();
    });
    const fonts = [
      '400 16px "Jersey 10"',
      '500 16px "Chivo Mono"',
      '400 16px "Chivo Mono"',
      '700 16px "Chivo Mono"',
    ];
    Promise.allSettled([
      ...art,
      ...fonts.map((font) => document.fonts.load(font)),
    ]).then(() => {
      if (!mounted) return;
      delete document.documentElement.dataset.loading;
      if (document.documentElement.dataset.intro === "start") {
        if (reduced) move("close", true);
        else intro.current = setTimeout(() => move("close", true), 1200);
      }
    });
    return () => {
      mounted = false;
      clearTimeout(intro.current);
      clearTimeout(arrival.current);
    };
  }, [move]);
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (!on) {
        event.preventDefault();
        screenPower(true);
        return;
      }
      if (
        (event.target as HTMLElement)?.closest(
          "input,textarea,select,[contenteditable=true]",
        )
      )
        return;
      if (event.key === "Escape" && (view === "portrait" || view === "group"))
        move("room");
      if (["+", "=", "-"].includes(event.key)) {
        event.preventDefault();
        move(event.key === "-" ? "room" : "close");
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [move, on, screenPower, view]);
  return (
    <>
      <div className="room-art">
        <button
          type="button"
          className="wall-photo portrait-print"
          aria-label="View framed portrait"
          disabled={view !== "room"}
          onClick={() => move("portrait")}
        />
        <button
          type="button"
          className="wall-photo group-print"
          aria-label="View framed group photo"
          disabled={view !== "room"}
          onClick={() => move("group")}
        />
        <button
          type="button"
          className="tv-target"
          aria-label="Move closer to the TV"
          disabled={view !== "room"}
          onClick={() => move("close")}
        />
      </div>
      <button
        className="compact-camera"
        type="button"
        onClick={() => move(view === "room" ? "close" : "room")}
      >
        {view === "room"
          ? "Back to screen"
          : view === "close"
            ? "View room"
            : "Back to room"}
      </button>
      <div className="camera" role="group" aria-label="Camera">
        {[
          { label: "Zoom in", id: "zoom-in", room: false },
          { label: "Zoom out", id: "zoom-out", room: true },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            aria-label={item.label}
            aria-disabled={view === (item.room ? "room" : "close")}
            title={item.label}
            onClick={() => move(item.room ? "room" : "close")}
          >
            <span style={{ backgroundImage: `url(/icons/${item.id}.svg)` }} />
          </button>
        ))}
      </div>
      <div className="case-power">
        <i aria-hidden="true" />
        <button
          aria-label="Screen power"
          aria-pressed={on}
          onClick={() => screenPower(!on)}
        />
      </div>
      <button
        className="physical-power"
        aria-label="Monitor power switch"
        aria-pressed={on}
        onClick={() => screenPower(!on)}
      />
      <i className="physical-led" aria-hidden="true" />
    </>
  );
}
