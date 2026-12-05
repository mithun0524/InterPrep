"use client";

import { useEffect, useRef } from "react";

const BARS = 60;
const height = (x: number, t: number) => Math.round(4 + Math.abs(Math.sin(x * 0.5 + t * 4) * Math.cos(x * 0.13 - t)) * 24);

// Travelling waveform from the landing mock: bar heights follow a moving phase, redrawn ~16 times a second.
export function WaveBars() {
  const ref = useRef<SVGGElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rects = Array.from(ref.current?.children ?? []) as SVGRectElement[];
    let raf = 0;
    let last = 0;
    const loop = (ts: number) => {
      if (ts - last > 60) {
        last = ts;
        rects.forEach((r, x) => {
          const h = height(x, ts / 1000);
          r.setAttribute("y", String(30 - h));
          r.setAttribute("height", String(h * 2));
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <svg viewBox="0 0 300 60" aria-hidden="true">
      <g ref={ref}>
        {Array.from({ length: BARS }, (_, x) => {
          const h = height(x, 0);
          return <rect key={x} x={x * 5} y={30 - h} width="2.4" height={h * 2} />;
        })}
      </g>
    </svg>
  );
}
