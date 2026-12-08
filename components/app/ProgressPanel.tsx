"use client";

import type { TopicArea } from "@/constants";

import { useStartInterview } from "./Composer";

type Props = {
  latest: number;
  sinceFirst: number;
  trend: { date: string; score: number }[];
  weakestCategories: { name: string; score: number }[];
  weakestArea: TopicArea | null;
  limited: boolean;
};

// Same frame as the mock: x 10..390, y 100 (lowest score) up to 30 (highest).
function points(scores: number[]) {
  const lo = Math.min(...scores);
  const span = Math.max(...scores) - lo || 1;
  const ys = scores.map((s) => 100 - ((s - lo) / span) * 70);
  if (ys.length === 1) ys.push(ys[0]);
  return ys.map((y, i) => `${10 + (i * 380) / (ys.length - 1)},${Math.round(y)}`);
}

export function ProgressPanel({ latest, sinceFirst, trend, weakestCategories, weakestArea, limited }: Props) {
  const { run, pending, error } = useStartInterview();
  const pts = points(trend.map((t) => t.score));
  const line = pts.join(" ");

  return (
    <div className="prog">
      <h2>Progress</h2>
      <div className="big">
        <b>{latest}</b>
        {trend.length > 1 && (
          <span className={sinceFirst < 0 ? "dn" : ""}>
            {sinceFirst > 0 ? `+${sinceFirst}` : sinceFirst} since your first
          </span>
        )}
      </div>
      <svg viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden>
        <defs>
          <linearGradient id="home-trend" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#b9b0ff" stopOpacity=".6" />
            <stop offset="1" stopColor="#b9b0ff" stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon points={`10,110 ${line} 390,110`} fill="url(#home-trend)" />
        <polyline points={line} fill="none" stroke="#1b1640" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
      <div className="wk">
        <span className="mono">Weakest areas</span>
        {weakestCategories.map((c, i) => (
          <div key={c.name} className={`row${i === 0 ? " low" : ""}`}>
            <span>{c.name}</span>
            <i style={{ "--v": `${c.score}%` } as React.CSSProperties} />
            <b>{c.score}</b>
          </div>
        ))}
        {weakestArea && (
          <button
            type="button"
            disabled={pending || limited}
            onClick={() => run({ kind: "practice", area: weakestArea })}
          >
            {pending ? "Starting…" : `Practise ${weakestArea.toLowerCase()} →`}
          </button>
        )}
        {error && (
          <p className="err" role="alert">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
