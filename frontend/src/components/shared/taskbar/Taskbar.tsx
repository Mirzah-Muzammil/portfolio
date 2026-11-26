"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { apps } from "../desktop/DesktopIcons";
import { AfternoonSound } from "./AfternoonSound";

export function Taskbar({ documents }: { documents: Record<string, string> }) {
  const path = usePathname();
  const documentTitle = documents[path.replace(/\/$/, "")];
  const active = apps.find((app) => path.split("/")[1] === app.id);
  const [time, setTime] = useState("00:00");
  useEffect(() => {
    const tick = () =>
      setTime(
        new Date().toLocaleTimeString("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      );
    const first = setTimeout(tick, 0);
    const timer = setInterval(tick, 10000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);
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
        <AfternoonSound />
        <time className="clock">{time}</time>
      </div>
    </footer>
  );
}
