import { Reveal } from "./Reveal";

const PTS: [number, number, number][] = [
  [30, 190, 54],
  [150, 160, 63],
  [270, 130, 69],
  [390, 90, 78],
  [520, 50, 84],
];

// The line draws in through CSS once Reveal adds .in; no client code of its own.
export function GrowChart() {
  const line = PTS.map(([x, y]) => `${x},${y}`).join(" ");
  return (
    <section>
      <Reveal className="wrap grow-grid">
        <div>
          <div className="tag">#4 Grow</div>
          <h2>
            Better <em>Every</em> Attempt
          </h2>
          <p className="grow-p">
            Retake an interview and see what changed. Candor tracks each category over time and points you at the weakest one next.
          </p>
        </div>
        <Reveal className="chart gch">
          <div className="gtop">
            <span>Overall score · Senior frontend</span>
            <b>+30</b>
          </div>
          <svg viewBox="0 0 560 230" width="100%" aria-hidden="true">
            <defs>
              <linearGradient id="gfill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stopColor="var(--accent)" stopOpacity=".55" />
                <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
              </linearGradient>
            </defs>
            <g stroke="var(--ink-2)" strokeDasharray="1 5" opacity=".45">
              <line x1="0" y1="60" x2="560" y2="60" />
              <line x1="0" y1="120" x2="560" y2="120" />
              <line x1="0" y1="180" x2="560" y2="180" />
            </g>
            <polygon className="garea" points={`30,215 ${line} 520,215`} fill="url(#gfill)" />
            <polyline className="gline" points={line} pathLength={1} fill="none" stroke="var(--ink)" strokeWidth="2.5" strokeLinejoin="round" />
            <g className="gdots" fill="var(--paper)" stroke="var(--ink)" strokeWidth="2">
              {PTS.map(([x, y], i) => (
                <circle key={x} cx={x} cy={y} r={i === PTS.length - 1 ? 6 : 4.5} style={{ transitionDelay: `${0.3 * (i + 1)}s` }} />
              ))}
            </g>
            <g className="glbl" fontFamily="var(--font-oswald)" fontSize="16" fill="var(--ink)">
              {PTS.map(([x, y, v], i) => (
                <text key={x} x={x} y={i === PTS.length - 1 ? y - 14 : y + 24} textAnchor="middle" style={{ transitionDelay: `${0.3 * (i + 1)}s` }}>
                  {v}
                </text>
              ))}
            </g>
          </svg>
          <div className="gax">
            <span>Attempt 1</span>
            <span>Attempt 5</span>
          </div>
          <div className="gcats">
            <div>
              <span>Problem solving</span>
              <em>41 → 74</em>
              <b>+33</b>
            </div>
            <div>
              <span>Communication</span>
              <em>62 → 85</em>
              <b>+23</b>
            </div>
            <div className="nx">
              <span>Next up</span>
              <em>Confidence &amp; clarity</em>
              <b>66</b>
            </div>
          </div>
        </Reveal>
      </Reveal>
    </section>
  );
}
