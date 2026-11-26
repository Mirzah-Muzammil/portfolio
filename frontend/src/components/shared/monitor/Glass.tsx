"use client";

import { useEffect, useRef, useState } from "react";

export function Glass() {
  const pane = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  useEffect(() => {
    const surface = pane.current;
    if (!surface) return;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setSize({ width, height });
    });
    observer.observe(surface);
    return () => observer.disconnect();
  }, []);
  const { width, height } = size;
  return (
    <div ref={pane} className="tube-overlay" aria-hidden="true">
      {width > 0 && (
        <>
          <svg width="0" height="0" className="filter-definition">
            <filter
              id="glass-curve"
              x="0"
              y="0"
              width={width}
              height={height}
              filterUnits="userSpaceOnUse"
              primitiveUnits="userSpaceOnUse"
              colorInterpolationFilters="sRGB"
            >
              <feImage
                href="/crt/curvature.png"
                x="0"
                y="0"
                width={width}
                height={height}
                preserveAspectRatio="none"
                result="map"
              />
              <feDisplacementMap
                in="SourceGraphic"
                in2="map"
                scale={Math.min(width, height) * (width < 810 ? 0.0288 : 0.036)}
                xChannelSelector="R"
                yChannelSelector="G"
              />
            </filter>
          </svg>
          <div className="curve" />
        </>
      )}
      <div className="glass" />
      <div className="glass-reflection" />
    </div>
  );
}
