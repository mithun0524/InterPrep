import Link from "next/link";
import type { ReactNode } from "react";

import { PRACTICE_MAX_SECONDS, SOURCE_LABEL } from "@/constants";
import { weakestReached } from "@/lib/report";
import { dayMonthUtc } from "@/lib/utils";

import { HeroActions, RefreshButton, StartPractice } from "./ReportActions";
import { TopicRow } from "./TopicRow";
import "./report.css";

const LOW = 65;

// Data comes in as props so the dev preview can render fixtures without Firebase.
export function ReportView({
  interview,
  feedback,
  limited,
}: {
  interview: Interview;
  feedback: Feedback;
  limited: boolean;
}) {
  const weakest = weakestReached(feedback.topics);
  const area = weakest ? (interview.topics[weakest.index]?.area ?? null) : null;
  const kind = interview.source.kind;
  const source = kind === "practice" ? SOURCE_LABEL.practice : `From ${SOURCE_LABEL[kind].toLowerCase()}`;
  const when = interview.durationSec
    ? `${dayMonthUtc(interview.createdAt)} · ${Math.ceil(interview.durationSec / 60)} min`
    : dayMonthUtc(interview.createdAt);
  const rows = [...feedback.topics]
    .sort((a, b) => a.index - b.index)
    .filter((t) => interview.topics[t.index]);

  return (
    <main className="rep">
      <section className="hero">
        <div>
          <div className="meta mono">
            <span>{interview.title}</span>
            <span>{source}</span>
            <span>{when}</span>
          </div>
          <div className="ov">
            <b>{feedback.totalScore}</b>
            <span>
              Overall
              <br />
              out of 100
            </span>
          </div>
          <p className="verdict">{feedback.verdict}</p>
          <HeroActions interviewId={interview.id} area={area} limited={limited} />
        </div>
        <div className="scores">
          {feedback.categoryScores.map((c) => (
            <div key={c.name} className={`sr${c.score < LOW ? " low" : ""}`}>
              <span>{c.name}</span>
              <i style={{ "--v": `${c.score}%` } as React.CSSProperties} />
              <b>{c.score}</b>
            </div>
          ))}
        </div>
      </section>

      {/* Legacy feedback has no topics: overall, verdict and categories only. */}
      {rows.length > 0 && (
        <section className="topics">
          <h2>Topic By Topic</h2>
          <p className="sub">Each topic is the question plus the follow-ups it led to. Open one to see what was missing.</p>
          <div className="tps">
            {rows.map((t) => (
              <TopicRow
                key={t.index}
                topic={interview.topics[t.index]}
                feedback={t}
                open={t === weakest}
                recordingUrl={feedback.recordingUrl}
                durationSec={interview.durationSec ?? null}
              />
            ))}
          </div>
        </section>
      )}

      {area && (
        <div className="next">
          <div>
            <span className="mono">Next up</span>
            <b>
              Your weakest area is <em>{area.toLowerCase()}</em>.
              <br />
              One short interview on it takes about {PRACTICE_MAX_SECONDS / 60} minutes.
            </b>
          </div>
          <StartPractice area={area} limited={limited} />
        </div>
      )}
    </main>
  );
}

// No feedback yet: still processing (retry) or nothing to score.
export function ReportMessage({ title, message, retry }: { title: string; message: string; retry: boolean }) {
  let action: ReactNode = <RefreshButton />;
  if (!retry)
    action = (
      <Link className="btn" href="/">
        Start a new interview
      </Link>
    );
  return (
    <main className="rep">
      <section className="msg">
        <span className="mono">{title}</span>
        <h1>{message}</h1>
        {action}
      </section>
    </main>
  );
}
