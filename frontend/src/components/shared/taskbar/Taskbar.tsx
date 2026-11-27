"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { apps } from "../desktop/DesktopIcons";
import {
  readPreferences,
  roomTime,
  watchPreferences,
} from "@/lib/tv-preferences";
import { RoomSound } from "./RoomSound";

export function Taskbar({ documents }: { documents: Record<string, string> }) {
  const path = usePathname();
  const documentTitle = documents[path.replace(/\/$/, "")];
  const active = apps.find((app) => path.split("/")[1] === app.id);
  const [seconds, setSeconds] = useState(false);
  const [time, setTime] = useState("00:00");
  useEffect(() => {
    const tick = () => {
      const settings = readPreferences();
      const suffix = seconds
        ? ":" +
          (settings.time
            ? "00"
            : String(new Date().getSeconds()).padStart(2, "0"))
        : "";
      setTime(roomTime(settings.time) + suffix);
      document.documentElement.style.setProperty(
        "--tube-brightness",
        String(settings.brightness / 100),
      );
      document.documentElement.dataset.scanlines = settings.scanlines
        ? "on"
        : "off";
    };
    const unsubscribe = watchPreferences(tick);
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, seconds ? 1000 : 10000);
    return () => {
      unsubscribe();
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [seconds]);
  return (
    <footer className="taskbar">
      <div className="task-left">
        <nav className="pins" aria-label="Pinned pages">
          {apps.map(({ id, name }) => (
            <Link
              href={"/" + id}
              className="keycap"
              key={id}
              aria-label={name}
              aria-current={active?.id === id ? "page" : undefined}
            >
              <span
                className="pin-icon"
                style={{ backgroundImage: `url(/icons/${id}.svg)` }}
              />
              <span className="pin-tip">{name}</span>
            </Link>
          ))}
        </nav>
        {active ? (
          <Link
            className={
              documentTitle ? "active-task parent-task" : "active-task"
            }
            href={"/" + active.id}
          >
            {active.name}
          </Link>
        ) : (
          <span className="task-note">Mirzah’s desktop</span>
        )}
        {documentTitle && (
          <Link className="active-task" href={path}>
            {documentTitle}
          </Link>
        )}
      </div>
      <div className="task-status">
        {!active && (
          <Link href="/contact" className="availability">
            <i />
            Get in touch
          </Link>
        )}
        <RoomSound />
        <button
          type="button"
          className="clock-toggle"
          aria-label="Show seconds"
          aria-pressed={seconds}
          onClick={() => setSeconds(!seconds)}
        >
          <time className="clock">{time}</time>
        </button>
      </div>
    </footer>
  );
}
