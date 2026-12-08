import Link from "next/link";

import { computeProgress, joinAttempts } from "@/lib/progress";
import { dayMonthUtc } from "@/lib/utils";

import { PractiseLink } from "./ReportActions";
import "./progress.css";

export type ProgressRange = "30d" | "all";

const RANGES: Array<{ key: ProgressRange; href: string; label: string }> = [
  { key: "30d", href: "/progress?range=30d", label: "30 days" },
  { key: "all", href: "/progress", label: "All time" },
];

const signed = (n: number) => (n > 0 ? `+${n}` : `${n}`);
const plural = (n: number) => `${n} interview${n === 1 ? "" : "s"}`;

// Trend frame from the mock: x 40..760, lowest score at y 160, highest at y 76.
function trendPoints(scores: number[]) {
  const lo = Math.min(...scores);
  const span = Math.max(...scores) - lo;
  return scores.map((s, i) => ({
    x: scores.length === 1 ? 400 : Math.round(40 + (i * 720) / (scores.length - 1)),
    y: span ? Math.round(160 - ((s - lo) / span) * 84) : 118,
  }));
}

// Data comes in as props so the dev preview can render fixtures without Firebase.
export function ProgressView({
  interviews,
  feedbackMap,
  range,
  now,
  limited,
}: {
  interviews: Interview[];
  feedbackMap: Record<string, Feedback>;
  range: ProgressRange;
  now: Date;
  limited: boolean;
}) {
  const attempts = joinAttempts(interviews, feedbackMap);
  const p = computeProgress(attempts, range, now);

  const header = (
    <div className="ph">
      <div>
        <span className="mono">Progress</span>
        <h1>
          Better <em>Every</em> Attempt
        </h1>
      </div>
      {attempts.length > 0 && (
        <nav className="seg" aria-label="Range">
          {RANGES.map((r) => (
            <Link key={r.key} href={r.href} className={r.key === range ? "on" : ""} aria-current={r.key === range ? "page" : undefined}>
              {r.label}
            </Link>
          ))}
        </nav>
      )}
    </div>
  );

  if (p.latest === null)
    return (
      <main className="progress">
        {header}
        <p className="none">
          {attempts.length ? "No interviews in the last 30 days." : "Finish an interview to see your progress."}
        </p>
      </main>
    );

  const pts = trendPoints(p.trend.map((t) => t.score));
  // ponytail: labels thinned to about 8 so dense ranges stay legible; the latest is always labelled.
  const step = Math.ceil(pts.length / 8);
  const labelled = (i: number) => (pts.length - 1 - i) % step === 0;

  // One scale for every sparkline so rows compare: lowest score at y 40, highest at y 12.
  const all = p.byCategory.flatMap((c) => c.series);
  const lo = Math.min(...all);
  const span = Math.max(...all) - lo;
  const spark = (series: number[]) =>
    (series.length === 1 ? [series[0], series[0]] : series)
      .map((s, i, xs) => `${(4 + (i * 152) / (xs.length - 1)).toFixed(1)},${(span ? 40 - ((s - lo) / span) * 28 : 26).toFixed(1)}`)
      .join(" ");
  // The mock marks only the single weakest category.
  const low = new Set(p.weakestCategories.slice(0, 1).map((c) => c.name));

  return (
    <main className="progress">
      {header}
      <section className="trend">
        <div className="k">
          <span className="mono">Overall</span>
          <b>{p.latest}</b>
          {p.trend.length > 1 && p.sinceFirst !== null && (
            <span className={p.sinceFirst < 0 ? "dn" : ""}>{signed(p.sinceFirst)} since your first</span>
          )}
          <p>{plural(p.trend.length)}.</p>
        </div>
        <svg viewBox="0 0 800 240" role="img" aria-label={`Overall score per interview, latest ${p.latest}`}>
          <g stroke="#5a5486" strokeDasharray="1 5" opacity=".45">
            <line x1="0" y1="40" x2="800" y2="40" />
            <line x1="0" y1="120" x2="800" y2="120" />
            <line x1="0" y1="200" x2="800" y2="200" />
          </g>
          {pts.length > 1 && (
            <polyline
              className="line"
              pathLength={1}
              points={pts.map((q) => `${q.x},${q.y}`).join(" ")}
              fill="none"
              stroke="#1b1640"
              strokeWidth="2.5"
            />
          )}
          <g className="pts">
            <g fill="#efedf8" stroke="#1b1640" strokeWidth="2">
              {pts.map((q, i) => (
                <circle key={i} cx={q.x} cy={q.y} r={i === pts.length - 1 ? 6 : 4.5} />
              ))}
            </g>
            <g>
              {pts.map((q, i) =>
                labelled(i) ? (
                  <text key={i} x={q.x} y={q.y - 14} textAnchor="middle">
                    {p.trend[i].score}
                  </text>
                ) : null
              )}
            </g>
            <g className="ax">
              {pts.map((q, i) =>
                labelled(i) ? (
                  <text key={i} x={q.x} y="232" textAnchor="middle">
                    {dayMonthUtc(p.trend[i].date).toUpperCase()}
                  </text>
                ) : null
              )}
            </g>
          </g>
        </svg>
      </section>

      <div className="two">
        <div>
          <h2>
            By Category<small>First interview to latest.</small>
          </h2>
          {p.byCategory.map((c) => {
            const d = c.latest - c.first;
            return (
              <div key={c.name} className={`cr${low.has(c.name) ? " low" : ""}`}>
                <span>{c.name}</span>
                <svg viewBox="0 0 160 44" preserveAspectRatio="none" aria-hidden>
                  <polyline
                    points={spark(c.series)}
                    fill="none"
                    stroke={low.has(c.name) ? "#e0361b" : "#1b1640"}
                    strokeWidth="2"
                    vectorEffect="non-scaling-stroke"
                  />
                </svg>
                <em>
                  {c.first} → {c.latest}
                </em>
                <b className={d < 0 ? "dn" : ""}>{d === 0 ? "" : signed(d)}</b>
              </div>
            );
          })}
        </div>
        {p.byArea.length > 0 && (
          <div>
            <h2>
              By Topic<small>Average score for each topic you have been asked about.</small>
            </h2>
            {p.byArea.map((a) => {
              const weakest = a.area === p.weakestArea;
              return (
                <div key={a.area} className={`tr${weakest ? " low" : ""}`}>
                  <span>
                    {a.area}
                    {weakest && <PractiseLink area={a.area} limited={limited} />}
                  </span>
                  <em>{plural(a.count)}</em>
                  <i style={{ "--v": `${a.avg}%` } as React.CSSProperties} />
                  <b>{a.avg}</b>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}
