import { describe, expect, it } from "vitest";
import { computeProgress, deltaVsPrevious, joinAttempts } from "../progress";
import type { TopicArea } from "@/constants";

const mk = (
  id: string,
  createdAt: string,
  total: number,
  opts: {
    retakeOf?: string;
    cats?: number[];
    topics?: { area: TopicArea; score: number | null; reached?: boolean }[];
  } = {}
) => {
  const topics = opts.topics ?? [];
  const names = ["Communication", "Technical knowledge", "Problem solving"];
  const interview = {
    id,
    userId: "u",
    createdAt,
    title: id,
    level: "Senior",
    source: { kind: "role" },
    techstack: [],
    topics: topics.map((t) => ({ title: t.area, area: t.area, question: "q" })),
    retakeOf: opts.retakeOf,
  } as unknown as Interview;
  const feedback = {
    id: "f" + id,
    interviewId: id,
    userId: "u",
    createdAt,
    totalScore: total,
    categoryScores: (opts.cats ?? []).map((score, i) => ({ name: names[i], score, comment: "" })),
    verdict: "",
    topics: topics.map((t, index) => ({
      index,
      reached: t.reached ?? t.score !== null,
      score: t.score,
    })),
    recordingUrl: null,
  } as unknown as Feedback;
  return { interview, feedback };
};

const a1 = mk("a", "2026-11-24T10:00:00Z", 50, {
  cats: [66, 60, 41],
  topics: [{ area: "System design", score: 58 }, { area: "Performance", score: 80 }],
});
const a2 = mk("b", "2026-11-28T10:00:00Z", 54, {
  cats: [70, 64, 45],
  topics: [{ area: "System design", score: 55 }, { area: "Debugging", score: null }],
});
const a3 = mk("c", "2026-12-02T10:00:00Z", 63, {
  cats: [75, 70, 52],
  topics: [{ area: "System design", score: 58 }],
});
const a4 = mk("d", "2026-12-05T10:00:00Z", 71, { retakeOf: "c", cats: [81, 76, 58] });
const all = [a1, a2, a3, a4];
const NOW = new Date("2026-12-06T00:00:00Z");

describe("joinAttempts", () => {
  it("keeps only interviews with feedback, oldest first", () => {
    const fb = { d: a4.feedback, a: a1.feedback };
    const r = joinAttempts([a4.interview, a2.interview, a1.interview], fb);
    expect(r.map((x) => x.interview.id)).toEqual(["a", "d"]);
  });
});

describe("deltaVsPrevious", () => {
  it("compares with the earlier attempt of the same retake root", () => {
    expect(deltaVsPrevious(a4, all)).toBe(8);
    expect(deltaVsPrevious(a1, all)).toBeNull();
  });
});

describe("computeProgress", () => {
  const p = computeProgress(all, "all", NOW);
  it("latest and sinceFirst", () => {
    expect(p.latest).toBe(71);
    expect(p.sinceFirst).toBe(21);
    expect(p.trend.map((t) => t.score)).toEqual([50, 54, 63, 71]);
  });
  it("byArea averages, counts and skips unreached", () => {
    const sd = p.byArea.find((x) => x.area === "System design");
    expect(sd).toEqual({ area: "System design", avg: 57, count: 3 });
    expect(p.byArea.find((x) => x.area === "Debugging")).toBeUndefined();
    expect(p.weakestArea).toBe("System design");
    expect(p.byArea[0].area).toBe("Performance");
  });
  it("byCategory and weakestCategories", () => {
    expect(p.byCategory[0]).toEqual({
      name: "Communication",
      first: 66,
      latest: 81,
      series: [66, 70, 75, 81],
    });
    expect(p.weakestCategories).toEqual([
      { name: "Problem solving", score: 58 },
      { name: "Technical knowledge", score: 76 },
    ]);
  });
  it("30d range drops older attempts", () => {
    const r = computeProgress(all, "30d", new Date("2027-01-10T00:00:00Z"));
    expect(r.trend).toEqual([]);
    const r2 = computeProgress(all, "30d", new Date("2026-12-30T00:00:00Z"));
    expect(r2.trend.map((t) => t.score)).toEqual([63, 71]);
    expect(r2.sinceFirst).toBe(8);
  });
  it("single attempt gives sinceFirst 0", () => {
    expect(computeProgress([a1], "all", NOW).sinceFirst).toBe(0);
  });
  it("empty input", () => {
    const e = computeProgress([], "all", NOW);
    expect(e.latest).toBeNull();
    expect(e.sinceFirst).toBeNull();
    expect(e.trend).toEqual([]);
    expect(e.weakestArea).toBeNull();
  });
});
