"use client";

import { useEffect, useState } from "react";

const D0 =
  "M24 6c9.5.4 17.4 7 17.6 17.4.2 10-7.4 18.4-17.8 18.6C13.6 42.2 6.2 34.6 6.4 24.4 6.6 13.8 14 5.6 24 6z";
const D1 =
  "M25.5 6.4c9.2 1 16.4 8.4 16 17.8-.4 9.6-8.2 18-18 17.4C13.2 41 6 33.4 6.6 23.2 7.2 13.4 15.6 5.4 25.5 6.4z";

// Module state survives client navigations, resets on a full page load.
let shown = false;

export function Loader() {
  const [state, setState] = useState<"show" | "out" | "gone">("show");

  useEffect(() => {
    if (shown) {
      setState("gone");
      return;
    }
    shown = true;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t1 = setTimeout(() => {
      setState("out");
      window.dispatchEvent(new Event("candor:loaderdone"));
    }, reduced ? 200 : 1400);
    const t2 = setTimeout(() => setState("gone"), (reduced ? 200 : 1400) + 700);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, []);

  if (state === "gone") return null;
  const L = ["C", "A", "N", "D"];
  return (
    <div id="candor-loader" className={state === "out" ? "out" : ""}>
      <div className="ldw" aria-label="Candor">
        {L.map((c, i) => (
          <span key={c} style={{ animationDelay: `${i * 0.05}s` }}>
            {c}
          </span>
        ))}
        <svg className="ldo" viewBox="0 0 48 48" aria-hidden="true">
          <path d={D0} pathLength="1" fill="none" stroke="#b9b0ff" strokeWidth="7.5">
            <animate
              attributeName="d"
              dur="3.2s"
              repeatCount="indefinite"
              values={`${D0};${D1};${D0}`}
              calcMode="spline"
              keySplines=".45 0 .55 1;.45 0 .55 1"
            />
          </path>
        </svg>
        <span style={{ animationDelay: "0.2s" }}>R</span>
      </div>
    </div>
  );
}
