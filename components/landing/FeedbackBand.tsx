import { Reveal } from "./Reveal";

const BARS = [48, 56, 31, 68, 79, 37, 29, 26, 20, 69, 88, 55, 25, 46, 84, 86, 64, 53, 40, 31, 51, 45, 21, 100, 51, 52, 42, 39, 57, 55, 98, 65, 29, 95, 61, 67, 82, 49, 40, 49, 78, 53, 29, 88, 56, 18, 55, 91, 57, 83, 42, 70, 72, 94, 54, 73, 75, 38, 47, 57, 51, 23, 28, 23, 77, 98, 53, 84, 86, 100, 78, 61];
const FLAGGED = [34, 46]; // bars in the flagged phrase, inclusive
const SCORES: [string, number][] = [
  ["Communication", 81],
  ["Technical knowledge", 76],
  ["Problem solving", 58],
  ["Cultural fit", 79],
  ["Confidence & clarity", 72],
];

export function FeedbackBand() {
  return (
    <section className="band" id="feedback">
      <div className="wrap">
        <h2>
          Feedback, <em>Marked Up</em>
        </h2>
        <Reveal className="sheet">
          <div className="sl">
            <div className="q">
              <span>Q3 · System design · Senior Frontend</span>
              <span className="bad">58 / 100</span>
            </div>
            <div className="ans">
              &quot;We were slow, so I&apos;d add a cache in front of the database <span className="mark">and it should be fine</span>. Then
              we&apos;d monitor it.&quot;
            </div>
            <div className="crit">
              You never said what gets cached, for how long, or how it&apos;s invalidated when data changes. &quot;It should be fine&quot;
              reads as a guess.
            </div>
            <div className="better">
              <b>Stronger:</b> name the hot read path, cache the product list for 60s with write-through on price updates, and say how
              you&apos;d measure the hit rate.
            </div>
            <div className="replay">
              <span className="play" aria-hidden="true" />
              <div className="rw">
                <div className="rwb">
                  {BARS.map((h, k) => (
                    <i key={k} className={k >= FLAGGED[0] && k <= FLAGGED[1] ? "f" : undefined} style={{ height: `${h}%` }} />
                  ))}
                </div>
                <span className="ph" />
              </div>
              <span className="rt">0:42 / 1:58</span>
            </div>
          </div>
          <div className="scores">
            {SCORES.map(([name, v]) => (
              <div className={`sr${v < 60 ? " low" : ""}`} key={name}>
                <span>{name}</span>
                <i style={{ "--v": `${v}%` } as React.CSSProperties} />
                <b>{v}</b>
              </div>
            ))}
            <div className="sov">
              <span>Overall</span>
              <b data-count="71">71</b>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
