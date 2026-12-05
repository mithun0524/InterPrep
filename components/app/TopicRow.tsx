import { clock, splitMark } from "@/lib/report";

import { ReplayBar } from "./ReplayBar";

export function TopicRow({
  topic,
  feedback: f,
  open,
  recordingUrl,
  durationSec,
}: {
  topic: Topic;
  feedback: TopicFeedback;
  open: boolean;
  recordingUrl: string | null;
  durationSec: number | null;
}) {
  const n = String(f.index + 1).padStart(2, "0");
  const head = (
    <>
      <span className="n mono">{n}</span>
      <div className="tt">
        <b>{topic.title}</b>
        <span>{topic.question}</span>
      </div>
    </>
  );

  // Unreached topics have nothing to open: a plain row, not a disclosure.
  if (!f.reached || f.score === null)
    return (
      <div className="tp off">
        <div className="sum">
          {head}
          <em>Not reached</em>
        </div>
      </div>
    );

  const marked = splitMark(f.answerQuote, f.weakPhrase);
  return (
    <details className={`tp${f.score < 65 ? " low" : ""}`} open={open}>
      <summary className="sum">
        {head}
        <em>{f.summary}</em>
        <strong>{f.score}</strong>
        <i className="chev" />
      </summary>
      <div className="tb">
        {f.answerQuote && (
          <div className="ans">
            <span className="mono lbl">Your answer{f.startSec !== null && ` · ${clock(f.startSec)}`}</span>
            <p>
              &quot;
              {marked ? (
                <>
                  {marked[0]}
                  <mark>{marked[1]}</mark>
                  {marked[2]}
                </>
              ) : (
                f.answerQuote
              )}
              &quot;
            </p>
          </div>
        )}
        {f.missing && <div className="crit">{f.missing}</div>}
        {f.followUps.length > 0 && (
          <div className="fus">
            <span className="mono lbl">Follow-ups · {f.followUps.length}</span>
            {f.followUps.map((u, i) => (
              <div key={i} className="fu">
                <i className={u.handledWell ? "ok" : "x"} role="img" aria-label={u.handledWell ? "Handled well" : "Missed"} />
                <div>
                  <b>&quot;{u.question}&quot;</b>
                  <span>{u.note}</span>
                </div>
              </div>
            ))}
          </div>
        )}
        {f.stronger && (
          <div className="better">
            <span className="mono lbl">Stronger answer</span>
            <p>{f.stronger}</p>
          </div>
        )}
        {recordingUrl && f.startSec !== null && (
          <ReplayBar url={recordingUrl} startSec={f.startSec} endSec={f.endSec} durationSec={durationSec} />
        )}
      </div>
    </details>
  );
}
