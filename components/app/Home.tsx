import { INTERVIEW_MAX_SECONDS } from "@/constants";
import { computeProgress, joinAttempts } from "@/lib/progress";
import { dayMonthUtc } from "@/lib/utils";

import { Composer } from "./Composer";
import { ProgressPanel } from "./ProgressPanel";
import { RecentList } from "./RecentList";
import "./home.css";

// Data comes in as props so the dev preview can render fixtures without Firebase.
export function Home({
  interviews,
  feedbackMap,
  usage,
  now,
}: {
  interviews: Interview[];
  feedbackMap: Record<string, Feedback>;
  usage: { left: number; resetsOn: string };
  now: Date;
}) {
  const attempts = joinAttempts(interviews, feedbackMap);
  const p = computeProgress(attempts, "all", now);
  const limitLine = usage.left === 0 ? `No interviews left this month. More on ${dayMonthUtc(usage.resetsOn)}.` : null;

  return (
    <main className="home">
      <section className="start">
        <div>
          <span className="mono">New interview</span>
          <h1>
            What Are You
            <br />
            <em>Interviewing For?</em>
          </h1>
          <p>
            Paste the job, pick a role, or add your resume. Questions are written for it. Up to{" "}
            {INTERVIEW_MAX_SECONDS / 60} minutes, out loud.
          </p>
        </div>
        <Composer limitLine={limitLine} />
      </section>
      <div className="grid">
        <RecentList interviews={interviews} attempts={attempts} />
        {p.latest !== null && (
          <ProgressPanel
            latest={p.latest}
            sinceFirst={p.sinceFirst ?? 0}
            trend={p.trend}
            weakestCategories={p.weakestCategories}
            weakestArea={p.weakestArea}
            limited={usage.left === 0}
          />
        )}
      </div>
    </main>
  );
}
