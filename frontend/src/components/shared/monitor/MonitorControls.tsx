"use client";

import { useCallback, useEffect, useRef, useState } from "react";

import { useRouter } from "next/navigation";
import { ZoomButton } from "./ZoomButton";

type Destination = "room" | "close" | "portrait" | "group";
type Camera = Destination | "manual";

export function MonitorControls() {
  const router = useRouter();
  const [disk, setDisk] = useState<"idle" | "out" | "in">("idle");
  const [on, setOn] = useState(true);
  const [view, setView] = useState<Camera>("room");
  const [sliderOpen, setSliderOpen] = useState(false);
  const [zoom, setZoom] = useState(0);
  const slider = useRef<HTMLInputElement>(null);
  const subject = useRef<Destination>("close");
  const intro = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const arrival = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const screenPower = useCallback((power: boolean) => {
    document.documentElement.dataset.power = power ? "on" : "off";
    const desktop = document.querySelector<HTMLElement>(".screen-content");
    if (desktop) desktop.inert = !power;
    setOn(power);
  }, []);
  const move = useCallback((next: Destination, automatic = false) => {
    clearTimeout(intro.current);
    clearTimeout(arrival.current);
    const root = document.documentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (automatic && !reduced) root.dataset.intro = "running";
    else delete root.dataset.intro;
    delete root.dataset.zoomTarget;
    setSliderOpen(false);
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
  function openSlider() {
    const root = document.documentElement;
    if (view !== "manual") subject.current = view === "room" ? "close" : view;
    clearTimeout(intro.current);
    clearTimeout(arrival.current);
    root.dataset.zoomTarget = subject.current;
    const style = getComputedStyle(root);
    const progress = Number(style.getPropertyValue("--camera-progress")) || 0;
    adjustZoom(Math.round(Math.max(0, Math.min(1, progress)) * 100));
    setSliderOpen(true);
  }
  function adjustZoom(value: number) {
    const root = document.documentElement;
    root.style.setProperty("--manual-zoom", String(value / 100));
    delete root.dataset.intro;
    root.dataset.scene = "";
    root.dataset.camera = "manual";
    setView("manual");
    setZoom(value);
  }
  function closeSlider() {
    setSliderOpen(false);
    if (zoom === 0) move("room");
    else if (zoom === 100) move(subject.current);
  }
  useEffect(() => {
    if (sliderOpen) slider.current?.focus();
  }, [sliderOpen]);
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
          aria-pressed={view === "portrait"}
          disabled={view !== "room" && view !== "manual" && view !== "portrait"}
          onClick={() => move(view === "portrait" ? "room" : "portrait")}
        />
        <button
          type="button"
          className="wall-photo group-print"
          aria-label="View framed group photo"
          aria-pressed={view === "group"}
          disabled={view !== "room" && view !== "manual" && view !== "group"}
          onClick={() => move(view === "group" ? "room" : "group")}
        />
        <div className="disk-slot" data-disk={disk}>
          <span className="drive-mouth" aria-hidden="true" />
          <button
            type="button"
            className="drive-button"
            aria-label={
              disk === "out" ? "Insert floppy disk" : "Eject floppy disk"
            }
            aria-pressed={disk === "out"}
            disabled={view !== "room" && view !== "manual"}
            onClick={() =>
              setDisk((position) => (position === "out" ? "in" : "out"))
            }
          />
          <button
            type="button"
            className="disk-travel"
            aria-label="Read the letter on the floppy disk"
            disabled={disk !== "out" || (view !== "room" && view !== "manual")}
            onClick={() => {
              if (!on) screenPower(true);
              move("close");
              router.push("/letter/");
            }}
          >
            <span className="floppy" aria-hidden="true" />
          </button>
          <i key={disk} className="drive-light" aria-hidden="true" />
        </div>
        <button
          type="button"
          className="tv-target"
          aria-label="Move closer to the TV"
          disabled={view !== "room" && view !== "manual"}
          onClick={() => move("close")}
        />
      </div>
      {(view === "room" || view === "close") && (
        <ZoomButton
          className="compact-camera"
          onHold={openSlider}
          onStep={() => move(view === "room" ? "close" : "room")}
        >
          {view === "room" ? "Back to screen" : "View room"}
        </ZoomButton>
      )}
      <div className="camera" role="group" aria-label="Camera">
        {[
          { label: "Zoom in", id: "zoom-in", room: false },
          { label: "Zoom out", id: "zoom-out", room: true },
        ].map((item) => (
          <ZoomButton
            key={item.id}
            label={item.label}
            atLimit={view === (item.room ? "room" : "close")}
            onHold={openSlider}
            onStep={() => move(item.room ? "room" : "close")}
          >
            <span
              style={{ backgroundImage: "url(/icons/" + item.id + ".svg)" }}
            />
          </ZoomButton>
        ))}
      </div>
      {sliderOpen && (
        <div
          className="zoom-panel"
          role="group"
          aria-label="Manual zoom"
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              e.stopPropagation();
              closeSlider();
            }
          }}
        >
          <label htmlFor="camera-zoom">
            Zoom <output>{zoom}%</output>
          </label>
          <input
            id="camera-zoom"
            ref={slider}
            type="range"
            min="0"
            max="100"
            value={zoom}
            onChange={(e) => adjustZoom(Number(e.target.value))}
          />
          <button type="button" onClick={closeSlider}>
            Done
          </button>
        </div>
      )}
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
