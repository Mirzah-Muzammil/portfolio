"use client";

import { useEffect, useState } from "react";

export function Wallpaper({ name, intro }: { name: string; intro: string }) {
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
      </section>
    </>
  );
}
