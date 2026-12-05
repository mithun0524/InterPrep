import { Reveal } from "./Reveal";

// Static bars from the mock's wave at t=0; CSS moves them (wavebar) instead of a JS loop.
const WAVE = Array.from({ length: 60 }, (_, x) => Math.round(4 + Math.abs(Math.sin(x * 0.5) * Math.cos(x * 0.13)) * 24));

export function HowItWorks() {
  return (
    <section id="how">
      <div className="wrap">
        <Reveal as="h2">How It Works</Reveal>
        <Reveal className="cols">
          <div>
            <div className="tag">#1 Target</div>
            <h3>Built From The Job</h3>
            <p>Paste a job posting or pick a role and level. Questions are written for that job, not pulled from a generic list.</p>
            <div className="tile c1 jdp">
              <div className="jdh">
                <span className="pulse" />
                Reading job posting
              </div>
              <dl className="jdkv">
                <dt>Stack</dt>
                <dd>React · TypeScript · Web Vitals</dd>
                <dt>Level</dt>
                <dd>Senior</dd>
                <dt>Focus</dt>
                <dd>Performance, design systems</dd>
              </dl>
              <ol className="jdql">
                <li>Walk me through a perf regression you caught before users did.</li>
                <li>How would you design a shared component API for six teams?</li>
                <li>Tell me about a time you pushed back on a deadline.</li>
              </ol>
            </div>
          </div>
          <div>
            <div className="tag">#2 Speak</div>
            <h3>A Real Voice Interview</h3>
            <p>Talk out loud to an interviewer that listens, asks follow-ups when you&apos;re vague, and keeps the pace of a real loop.</p>
            <div className="tile c2 wave-tile">
              <div className="mono says">
                INTERVIEWER
                <br />
                <span>&quot;You said you cut load time by 40%. What did you try first that didn&apos;t work?&quot;</span>
              </div>
              <svg viewBox="0 0 300 60" aria-hidden="true">
                {WAVE.map((h, x) => (
                  <rect key={x} x={x * 5} y={30 - h} width="2.4" height={h * 2} style={{ animationDelay: `${(-x * 0.06).toFixed(2)}s` }} />
                ))}
              </svg>
            </div>
          </div>
          <div>
            <div className="tag">#3 Review</div>
            <h3>Honest, Answer By Answer</h3>
            <p>Every answer gets a score, what was missing and a stronger version. No flattery, no generic praise.</p>
            <div className="tile c3 rep">
              <div className="jdh">Interview report</div>
              <div className="rrs">
                {[
                  ["Q3 · System design", 58],
                  ["Q4 · Behavioural", 81],
                  ["Q5 · Debugging", 74],
                ].map(([name, v]) => (
                  <div className="rr" key={name}>
                    <span>{name}</span>
                    <i style={{ "--v": `${v}%` } as React.CSSProperties} />
                    <b>{v}</b>
                  </div>
                ))}
              </div>
              <ul className="notes">
                <li className="x">Never said what gets cached</li>
                <li className="x">No invalidation strategy</li>
                <li className="ok">Clear structure, good pace</li>
              </ul>
              <div className="ovr">
                <span>Overall</span>
                <b>71</b>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
