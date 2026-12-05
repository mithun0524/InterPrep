import { describe, expect, test } from "vitest";
import { adaptLegacyFeedback, adaptLegacyInterview } from "../interview-model";
import { computeProgress } from "../progress";
import { CATEGORY_NAMES } from "../schemas";

describe("adaptLegacyInterview", () => {
  test("maps legacy questions to topics", () => {
    const i = adaptLegacyInterview({
      id: "a",
      userId: "u",
      createdAt: "2026-01-01",
      questions: ["Q1", "Q2"],
      role: "Frontend",
      level: "Mid",
      type: "Technical",
    });
    expect(i.title).toBe("Frontend");
    expect(i.source.kind).toBe("role");
    expect(i.topics.length).toBe(2);
    expect(i.topics[0]).toEqual({ title: "Topic 1", area: "Communication", question: "Q1" });
    expect(i.userId).toBe("u");
    expect(i.createdAt).toBe("2026-01-01");
  });

  test("never throws on missing fields", () => {
    const i = adaptLegacyInterview({ id: "a" });
    expect(i.title).toBe("Interview");
    expect(i.level).toBe("");
    expect(i.topics).toEqual([]);
    expect(i.techstack).toEqual([]);
  });

  test("new-shape doc is unchanged except id", () => {
    const raw = {
      id: "ignored",
      userId: "u",
      createdAt: "d",
      title: "T",
      level: "Senior",
      source: { kind: "job" },
      techstack: ["react"],
      topics: [{ title: "A", area: "Security", question: "q" }],
      vapiCallId: "c1",
    };
    expect(adaptLegacyInterview({ ...raw, id: "real" })).toEqual({ ...raw, id: "real" });
  });
});

describe("adaptLegacyFeedback", () => {
  test("maps finalAssessment to verdict", () => {
    const f = adaptLegacyFeedback({
      id: "f",
      finalAssessment: "x",
      strengths: ["s"],
      categoryScores: [{ name: "n", score: 1, comment: "c" }],
    });
    expect(f.verdict).toBe("x");
    expect(f.topics).toEqual([]);
    expect(f.recordingUrl).toBeNull();
    expect(f.categoryScores).toHaveLength(1);
  });

  test("never throws on empty doc", () => {
    const f = adaptLegacyFeedback({ id: "f" });
    expect(f.totalScore).toBe(0);
    expect(f.verdict).toBe("");
    expect(f.categoryScores).toEqual([]);
  });
});

describe("legacy category names", () => {
  const OLD = ["Communication Skills", "Technical Knowledge", "Problem Solving", "Cultural Fit", "Confidence and Clarity"];
  const cats = (names: readonly string[]) => names.map((name) => ({ name, score: 50, comment: "" }));

  test("maps old names to the current ones, unknown names pass through", () => {
    const f = adaptLegacyFeedback({ id: "f", categoryScores: [...cats(OLD), { name: "Other", score: 1, comment: "" }] });
    expect(f.categoryScores.map((c) => c.name)).toEqual([...CATEGORY_NAMES, "Other"]);
  });

  test("one legacy and one new report give 5 category rows", () => {
    const iv = (id: string, createdAt: string) =>
      ({ id, userId: "u", createdAt, title: id, level: "", source: { kind: "role" }, techstack: [], topics: [] }) as Interview;
    const legacy = adaptLegacyFeedback({ id: "f1", interviewId: "a", categoryScores: cats(OLD) });
    const fresh = adaptLegacyFeedback({ id: "f2", interviewId: "b", categoryScores: cats(CATEGORY_NAMES) });
    const p = computeProgress(
      [
        { interview: iv("a", "2026-01-01"), feedback: legacy },
        { interview: iv("b", "2026-02-01"), feedback: fresh },
      ],
      "all",
      new Date("2026-03-01")
    );
    expect(p.byCategory).toHaveLength(5);
    expect(p.byCategory.every((c) => c.series.length === 2)).toBe(true);
  });
});
