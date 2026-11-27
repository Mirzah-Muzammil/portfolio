"use client";

import { useEffect, useRef, type ReactNode } from "react";

export function ZoomButton({
  label,
  className,
  atLimit,
  onStep,
  onHold,
  children,
}: {
  label?: string;
  className?: string;
  atLimit?: boolean;
  onStep: () => void;
  onHold: () => void;
  children: ReactNode;
}) {
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const held = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);
  return (
    <button
      type="button"
      className={className}
      aria-label={label}
      data-at-limit={atLimit}
      aria-keyshortcuts="ArrowDown"
      title={(label ?? "Camera") + " · Hold for manual zoom"}
      onPointerDown={(event) => {
        if (!event.isPrimary || event.button !== 0) return;
        clearTimeout(timer.current);
        held.current = false;
        event.currentTarget.setPointerCapture(event.pointerId);
        timer.current = setTimeout(() => {
          held.current = true;
          onHold();
        }, 420);
      }}
      onPointerUp={() => clearTimeout(timer.current)}
      onPointerCancel={() => {
        clearTimeout(timer.current);
        held.current = false;
      }}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key === "ArrowDown") {
          event.preventDefault();
          onHold();
        }
      }}
      onClick={() => {
        if (!held.current) onStep();
        held.current = false;
      }}
    >
      {children}
    </button>
  );
}
