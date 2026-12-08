import Link from "next/link";

import { SOURCE_LABEL } from "@/constants";
import { deltaVsPrevious, type Attempt } from "@/lib/progress";
import { dayMonthUtc } from "@/lib/utils";

export function RecentList({ interviews, attempts }: { interviews: Interview[]; attempts: Attempt[] }) {
  const byId = new Map(attempts.map((a) => [a.interview.id, a]));
  const newest = [...interviews].sort((x, y) => Date.parse(y.createdAt) - Date.parse(x.createdAt));
  return (
    <div>
      <h2>Recent Interviews</h2>
      {newest.length === 0 ? (
        <p className="none">Your interviews will show up here.</p>
      ) : (
        newest.map((iv) => {
          const a = byId.get(iv.id);
          const delta = a ? deltaVsPrevious(a, attempts) : null;
          const meta = iv.durationSec
            ? `${SOURCE_LABEL[iv.source.kind]} · ${Math.ceil(iv.durationSec / 60)} min`
            : SOURCE_LABEL[iv.source.kind];
          return (
            <Link key={iv.id} className="hr" href={`/interview/${iv.id}/feedback`}>
              <span className="mono">{dayMonthUtc(iv.createdAt)}</span>
              <div>
                <b>{iv.title}</b>
                <span>{meta}</span>
              </div>
              {a ? (
                <>
                  <em>{delta !== null && <i className={delta < 0 ? "dn" : ""}>{delta > 0 ? `+${delta}` : delta}</i>}</em>
                  <strong>{a.feedback.totalScore}</strong>
                </>
              ) : (
                <span className="nr">{iv.outcome === "nothing-answered" ? "Nothing answered" : iv.vapiCallId ? "Report not ready" : "Not started"}</span>
              )}
              <i className="arr">→</i>
            </Link>
          );
        })
      )}
    </div>
  );
}
