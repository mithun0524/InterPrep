import type { TopicArea } from "@/constants";

export interface Attempt {
  interview: Interview;
  feedback: Feedback;
}

const at = (a: Attempt) => Date.parse(a.interview.createdAt);
const mean = (xs: number[]) => Math.round(xs.reduce((s, x) => s + x, 0) / xs.length);

export function joinAttempts(interviews: Interview[], fb: Record<string, Feedback>): Attempt[] {
  return interviews
    .filter((i) => fb[i.id])
    .map((interview) => ({ interview, feedback: fb[interview.id] }))
    .sort((x, y) => at(x) - at(y));
}

export function deltaVsPrevious(a: Attempt, all: Attempt[]): number | null {
  const root = (x: Attempt) => x.interview.retakeOf ?? x.interview.id;
  const prev = all
    .filter((x) => root(x) === root(a) && at(x) < at(a))
    .sort((x, y) => at(y) - at(x))[0];
  return prev ? a.feedback.totalScore - prev.feedback.totalScore : null;
}

export function computeProgress(all: Attempt[], range: "30d" | "all", now: Date) {
  const cutoff = now.getTime() - 30 * 24 * 60 * 60 * 1000;
  const list = (range === "30d" ? all.filter((a) => at(a) >= cutoff) : [...all]).sort(
    (x, y) => at(x) - at(y)
  );

  const first = list[0];
  const last = list[list.length - 1];
  const latest = last ? last.feedback.totalScore : null;
  const sinceFirst = last ? last.feedback.totalScore - first.feedback.totalScore : null;
  const trend = list.map((a) => ({ date: a.interview.createdAt, score: a.feedback.totalScore }));

  const cats = new Map<string, number[]>();
  for (const a of list)
    for (const c of a.feedback.categoryScores) {
      if (!cats.has(c.name)) cats.set(c.name, []);
      cats.get(c.name)!.push(c.score);
    }
  const byCategory = [...cats].map(([name, series]) => ({
    name,
    first: series[0],
    latest: series[series.length - 1],
    series,
  }));

  const areas = new Map<TopicArea, { scores: number[]; attempts: Set<string> }>();
  for (const a of list)
    for (const t of a.feedback.topics) {
      const area = a.interview.topics[t.index]?.area as TopicArea | undefined;
      if (!area || !t.reached || t.score === null) continue;
      const e = areas.get(area) ?? { scores: [], attempts: new Set<string>() };
      e.scores.push(t.score);
      e.attempts.add(a.interview.id);
      areas.set(area, e);
    }
  const byArea = [...areas]
    .map(([area, e]) => ({ area, avg: mean(e.scores), count: e.attempts.size }))
    .sort((x, y) => y.avg - x.avg);

  const weakestArea = byArea.length ? byArea[byArea.length - 1].area : null;
  const weakestCategories = byCategory
    .map((c) => ({ name: c.name, score: c.latest }))
    .sort((x, y) => x.score - y.score)
    .slice(0, 2);

  return { latest, sinceFirst, trend, byCategory, byArea, weakestArea, weakestCategories };
}
