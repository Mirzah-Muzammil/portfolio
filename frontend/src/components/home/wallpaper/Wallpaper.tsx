"use client";

import { useEffect, useRef, useState } from "react";

export function Wallpaper({ name, intro }: { name: string; intro: string }) {
  const [saving, setSaving] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  const saver = useRef<HTMLButtonElement>(null);
  const lastTouch = useRef(0);
  useEffect(() => {
    if (!saving) return;
    saver.current?.focus();
    const wake = (event: KeyboardEvent) => {
      event.preventDefault();
      setSaving(false);
      trigger.current?.focus();
    };
    window.addEventListener("keydown", wake);
    return () => window.removeEventListener("keydown", wake);
  }, [saving]);
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let index = 0;
    let timer: ReturnType<typeof setInterval>;
    const delay = setTimeout(() => {
      timer = setInterval(() => {
        index += 1;
        setCount(index);
        if (index >= intro.length) clearInterval(timer);
      }, 24);
    }, 150);
    return () => {
      clearTimeout(delay);
      clearInterval(timer);
    };
  }, [intro]);
  return (
    <>
      <section className="wallpaper" aria-label="Introduction">
        <h1>{name}</h1>
        <p className="type-line" aria-label={intro}>
          <span className="text-space" aria-hidden="true">
            {intro}
          </span>
          <span className="type-ink" aria-hidden="true">
            {count === null ? intro : intro.slice(0, count)}
            <i />
          </span>
        </p>
        <button
          type="button"
          className="saver-trigger"
          aria-label="Start screensaver"
          ref={trigger}
          onClick={(e) => {
            if (e.detail === 0) setSaving(true);
          }}
          onDoubleClick={() => setSaving(true)}
          onPointerUp={(e) => {
            if (e.pointerType !== "touch") return;
            const now = performance.now();
            if (lastTouch.current && now - lastTouch.current < 350)
              setSaving(true);
            lastTouch.current = now;
          }}
        />
      </section>
      {saving && (
        <button
          type="button"
          className="saver-stage"
          aria-label="Wake desktop"
          ref={saver}
          onClick={() => {
            setSaving(false);
            trigger.current?.focus();
          }}
        >
          <span className="saver-x">
            <span className="saver-y" aria-hidden="true">
              {name
                .split(" ")
                .map((part) => part[0])
                .slice(0, 2)
                .join("")}
            </span>
          </span>
        </button>
      )}
    </>
  );
}
