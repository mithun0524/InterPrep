"use client";

import { useEffect, useState } from "react";

import { MorphO } from "./MorphO";

// Module state survives client navigations, resets on a full page load.
let shown = false;

export function Loader() {
  const [state, setState] = useState<"show" | "out" | "gone">("show");

  useEffect(() => {
    if (shown) {
      setState("gone");
      window.dispatchEvent(new Event("candor:loaderdone"));
      return;
    }
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const t1 = setTimeout(() => {
      shown = true; // only once the sequence completes (StrictMode re-runs the effect)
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
        <MorphO className="ldo" stroke="#b9b0ff" drawn />
        <span style={{ animationDelay: "0.2s" }}>R</span>
      </div>
    </div>
  );
}
