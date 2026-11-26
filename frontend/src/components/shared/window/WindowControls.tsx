"use client";

import Link from "next/link";
import { useRef, useState } from "react";

export function WindowTitlebar({
  title,
  parent,
}: {
  title: string;
  parent: string;
}) {
  const header = useRef<HTMLElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
    scale: number;
  } | null>(null);
  const [max, setMax] = useState(false);
  function maximize() {
    if (matchMedia("(max-width:809px)").matches) return;
    header.current?.closest(".app-window")?.classList.toggle("maximized", !max);
    setMax(!max);
  }
  return (
    <header
      ref={header}
      className="titlebar"
      onDoubleClick={(event) => {
        if (!(event.target as HTMLElement).closest("a,button")) maximize();
      }}
      onPointerDown={(event) => {
        if (
          max ||
          event.button !== 0 ||
          matchMedia("(max-width:809px)").matches ||
          (event.target as HTMLElement).closest("a,button")
        )
          return;
        const win = header.current?.closest<HTMLElement>(".app-window");
        if (!win) return;
        drag.current = {
          x: event.clientX,
          y: event.clientY,
          left: Number(win.dataset.dx || 0),
          top: Number(win.dataset.dy || 0),
          scale: win.getBoundingClientRect().width / win.offsetWidth,
        };
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={(event) => {
        const start = drag.current;
        const win = header.current?.closest<HTMLElement>(".app-window");
        const screen = win?.closest<HTMLElement>(".screen-content");
        if (!start || !win || !screen) return;
        const dx = Math.min(
          screen.clientWidth - win.offsetLeft - 80,
          Math.max(
            80 - win.offsetLeft - win.offsetWidth,
            start.left + (event.clientX - start.x) / start.scale,
          ),
        );
        const dy = Math.min(
          screen.clientHeight - win.offsetTop - 100,
          Math.max(
            -win.offsetTop,
            start.top + (event.clientY - start.y) / start.scale,
          ),
        );
        win.dataset.dx = String(dx);
        win.dataset.dy = String(dy);
        win.style.setProperty("--dx", dx + "px");
        win.style.setProperty("--dy", dy + "px");
      }}
      onLostPointerCapture={() => {
        drag.current = null;
      }}
    >
      <strong>{title}</strong>
      <div>
        <button
          type="button"
          className="window-button maximize"
          aria-label={max ? "Restore window" : "Maximize window"}
          aria-pressed={max}
          onClick={maximize}
        >
          <span aria-hidden="true">{max ? "❐" : "▭"}</span>
        </button>
        <Link href={parent} className="window-button" aria-label="Close window">
          <span aria-hidden="true">×</span>
        </Link>
      </div>
    </header>
  );
}
