// Typed fixtures from the Candor mocks (home / report / progress). Used by the dev preview only.
import type { TopicArea } from "@/constants";

const USER = "fx-user";

const QUESTIONS: Array<[TopicArea, string]> = [
  ["Performance", "Walk me through a perf regression you caught before users did."],
  ["System design", "Design the caching layer for a product catalogue."],
  ["Design systems", "How would you design a shared component API for six teams?"],
  ["Debugging", "A checkout bug only happens on Safari. Where do you start?"],
  ["Behavioural", "Tell me about a time you pushed back on a deadline."],
  ["Mentoring", "How do you help a junior who keeps missing reviews?"],
];

const SUMMARIES = [
  "Specific numbers, clear cause, clean fix.",
  "Named a cache but never said what, how long, or how it is invalidated.",
  "Good on versioning. Skipped how teams ask for changes.",
  "Logical steps, but jumped to a fix before reproducing.",
  "Clear story with a real outcome.",
  "Kind, but no concrete plan or check-in.",
];

const interview = (
  id: string,
  createdAt: string,
  durationSec: number,
  extra: Partial<Interview> = {}
): Interview => ({
  id,
  userId: USER,
  createdAt,
  title: "Senior Frontend",
  level: "Senior",
  source: { kind: "job" },
  techstack: ["React", "TypeScript", "Next.js"],
  topics: QUESTIONS.map(([area, question]) => ({ title: area, area, question })),
  callStartedAt: createdAt,
  durationSec,
  ...extra,
});

const interviews: Interview[] = [
  // Titles, sources and durations follow the Home mock's recent list.
  interview("iv1", "2026-11-24T10:00:00.000Z", 900, { title: "Payments team", source: { kind: "resume" } }),
  interview("iv2", "2026-11-28T10:00:00.000Z", 720, { title: "Frontend · Mid", level: "Mid", source: { kind: "role" } }),
  // Retakes point at the root (retakeInterview stores orig.retakeOf ?? orig.id): +9 and +8.
  interview("iv3", "2026-12-02T10:00:00.000Z", 900, { retakeOf: "iv2" }),
  interview("iv4", "2026-12-05T10:00:00.000Z", 840, { retakeOf: "iv2" }),
];

const topicFeedback = (index: number, score: number | null): TopicFeedback => {
  const sysDesign = index === 1;
  return {
    index,
    reached: score !== null,
    score,
    summary: score === null ? "" : SUMMARIES[index],
    answerQuote: sysDesign && score !== null ? "We were slow, so I'd add a cache in front of the database and it should be fine. Then we'd monitor it." : "",
    weakPhrase: sysDesign && score !== null ? "it should be fine" : null,
    missing: sysDesign && score !== null ? "You never said what gets cached, for how long, or how it's invalidated when data changes." : "",
    followUps:
      sysDesign && score !== null
        ? [
            { question: "What exactly would you cache?", handledWell: false, note: "You said \"the hot stuff\" and moved on. Name the endpoint or query." },
            { question: "How would you know it's working?", handledWell: true, note: "Good: hit rate and p95 latency before and after." },
          ]
        : [],
    stronger:
      sysDesign && score !== null
        ? "Name the hot read path, cache the product list for 60 seconds with write-through on price updates, and say how you'd measure the hit rate."
        : "",
    startSec: score === null ? null : 40 + index * 120,
    endSec: score === null ? null : 150 + index * 120,
  };
};

const CATEGORIES = ["Communication", "Technical knowledge", "Problem solving", "Cultural fit", "Confidence & clarity"];

const feedback = (
  interviewId: string,
  totalScore: number,
  cats: number[],
  topicScores: Array<number | null>,
  verdict: string
): Feedback => ({
  id: `fb-${interviewId}`,
  interviewId,
  userId: USER,
  createdAt: interviews.find((i) => i.id === interviewId)!.createdAt,
  totalScore,
  categoryScores: CATEGORIES.map((name, i) => ({ name, score: cats[i], comment: "" })),
  verdict,
  topics: topicScores.map((s, i) => topicFeedback(i, s)),
  recordingUrl: null,
});

const feedbackMap: Record<string, Feedback> = {
  iv1: feedback("iv1", 50, [58, 52, 41, 55, 48], [62, 40, 55, 52, 58, null], "Decent examples, but answers stayed general. The call ended before the last topic."),
  iv2: feedback("iv2", 54, [62, 58, 46, 60, 51], [66, 44, 58, 55, 62, 40], "Clearer structure this time. System design is still thin."),
  iv3: feedback("iv3", 63, [72, 68, 52, 70, 60], [76, 50, 70, 64, 72, 58], "Good progress on structure. Pushed back on specifics only when prompted."),
  iv4: feedback(
    "iv4",
    71,
    [81, 76, 58, 79, 72],
    [84, 58, 77, 74, 81, 69],
    "Strong on structure and real examples. You went vague when pushed on specifics, mostly in system design."
  ),
};

// Report screen: latest attempt, +8 vs the 2 Dec attempt it retakes.
const report = { interview: interviews[3], feedback: feedbackMap.iv4, delta: 8 };

const usage = { used: 1, limit: 3, left: 2, resetsOn: "2027-01-01T00:00:00.000Z" };

export const fixtures = { interviews, feedbackMap, report, usage };
