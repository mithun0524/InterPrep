"use client";

import { Fragment, useEffect, useState } from "react";

import "./captions.css";

// Live captions: words 0..revealUpTo-1 are shown (blur to sharp). The speaker label
// blurs in again whenever a new line starts. flag = [from, to) word range to mark.
export function Captions({
  words,
  revealUpTo,
  tone,
  flag,
  note,
  noteOn = false,
  showWho = true,
}: {
  words: string[];
  revealUpTo: number;
  tone: "interviewer" | "you";
  flag?: [number, number];
  note?: string;
  noteOn?: boolean;
  showWho?: boolean;
}) {
  const [whoOn, setWhoOn] = useState(false);
  useEffect(() => {
    setWhoOn(false);
    let r2 = 0;
    const r1 = requestAnimationFrame(() => (r2 = requestAnimationFrame(() => setWhoOn(true))));
    return () => {
      cancelAnimationFrame(r1);
      cancelAnimationFrame(r2);
    };
  }, [words]);

  return (
    <div className={`caps${tone === "you" ? " you" : ""}`}>
      {showWho && <div className={`cap-who${whoOn ? " on" : ""}`}>{tone === "you" ? "You" : "Interviewer"}</div>}
      <p className="cap">
        {words.map((w, k) => (
          <Fragment key={k}>
            {k > 0 && " "}
            <span className={`w${flag && k >= flag[0] && k < flag[1] ? " flag" : ""}${k < revealUpTo ? " on" : ""}`}>{w}</span>
          </Fragment>
        ))}
        {note && <span className={`cap-note${noteOn ? " on" : ""}`}>{note}</span>}
      </p>
    </div>
  );
}
