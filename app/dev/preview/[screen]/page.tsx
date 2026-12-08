import { notFound } from "next/navigation";

import { Home } from "@/components/app/Home";
import { InterviewRoom, type RoomState } from "@/components/app/InterviewRoom";
import { ProgressView } from "@/components/app/ProgressView";
import { ReportMessage, ReportView } from "@/components/app/ReportView";
import { TopBar } from "@/components/app/TopBar";
import { Landing } from "@/components/landing/Landing";
import { fixtures } from "@/lib/fixtures";
import { adaptLegacyFeedback } from "@/lib/interview-model";

// Dev only, fixtures only: must never touch Firebase (no getCurrentUser, no readers).
const SCREENS = ["landing", "home", "room", "report", "progress"];
const ROOM_STATES: RoomState[] = ["ready", "connecting", "live", "ended", "writing", "error"];

// Home variants: ?state=empty (no interviews), ?state=limit (no interviews left).
function homeData(state?: string) {
  if (state === "empty") return { ...fixtures, interviews: [], feedbackMap: {} };
  if (state === "limit") return { ...fixtures, usage: { ...fixtures.usage, used: 3, left: 0 } };
  return fixtures;
}

// Report variants: ?state=processing | nothing | legacy | norecording | unreached | limit.
function reportScreen(state?: string) {
  const { interview, feedback } = fixtures.report;
  if (state === "processing")
    return <ReportMessage title={interview.title} message="Your call is still processing. Try again in a moment." retry />;
  if (state === "nothing")
    return (
      <ReportMessage title={interview.title} message="Nothing was answered, so there is nothing to score." retry={false} />
    );
  if (state === "legacy") {
    const legacy = adaptLegacyFeedback({
      id: "fb-legacy",
      interviewId: interview.id,
      userId: interview.userId,
      createdAt: interview.createdAt,
      totalScore: feedback.totalScore,
      categoryScores: feedback.categoryScores,
      finalAssessment: feedback.verdict,
    });
    return <ReportView interview={interview} feedback={legacy} limited={false} />;
  }
  const recordingUrl = state === "norecording" ? null : "/dev/preview/recording";
  // Last topic never reached: text emptied, no score, no times (as normalizeFeedback leaves it).
  const topics =
    state === "unreached"
      ? feedback.topics.map((t, i, all) =>
          i === all.length - 1
            ? { ...t, reached: false, score: null, summary: "", answerQuote: "", weakPhrase: null, missing: "", followUps: [], stronger: "", startSec: null, endSec: null }
            : t
        )
      : feedback.topics;
  return (
    <ReportView interview={interview} feedback={{ ...feedback, topics, recordingUrl }} limited={state === "limit"} />
  );
}

export default async function PreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ screen: string }>;
  searchParams: Promise<{ state?: string; range?: string }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { screen } = await params;
  const { state, range } = await searchParams;
  const data = homeData(state);
  if (!SCREENS.includes(screen)) notFound();

  if (screen === "landing") return <Landing />;
  if (screen === "room") {
    const iv = fixtures.report.interview;
    // ?state=ready|connecting|live|ended|writing|error
    const s = (ROOM_STATES as string[]).includes(state ?? "") ? (state as RoomState) : "ready";
    return (
      <InterviewRoom
        interview={{ id: iv.id, title: iv.title, topics: iv.topics, practice: false }}
        previewState={s}
      />
    );
  }

  const active = screen === "progress" ? "progress" : screen === "home" ? "home" : undefined;
  return (
    <div className="min-h-screen bg-paper text-ink">
      <TopBar active={active} usage={data.usage} user={{ name: "Mithun", email: "mithun@example.com" }} />
      {screen === "report" ? (
        reportScreen(state)
      ) : screen === "home" ? (
        <Home
          interviews={data.interviews}
          feedbackMap={data.feedbackMap}
          usage={data.usage}
          now={new Date("2026-12-05T12:00:00.000Z")}
        />
      ) : (
        // progress: ?state=empty (no interviews), ?range=30d
        <ProgressView
          interviews={data.interviews}
          feedbackMap={data.feedbackMap}
          range={range === "30d" ? "30d" : "all"}
          now={new Date("2026-12-05T12:00:00.000Z")}
          limited={data.usage.left === 0}
        />
      )}
    </div>
  );
}
