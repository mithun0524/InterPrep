import { describe, expect, it } from "vitest";
import { normalizeFeedback } from "../feedback";
import { CATEGORY_NAMES, createInterviewInput, generatedFeedback, generatedPlan } from "../schemas";

const ok = (v: unknown) => createInterviewInput.safeParse(v).success;

describe("createInterviewInput", () => {
  it("rejects a 12,001-character job", () => {
    expect(ok({ kind: "job", text: "a".repeat(12_001) })).toBe(false);
    expect(ok({ kind: "job", text: "a".repeat(12_000) })).toBe(true);
  });
  it("rejects a 301-character role", () => {
    expect(ok({ kind: "role", text: "a".repeat(301) })).toBe(false);
    expect(ok({ kind: "role", text: "Staff backend" })).toBe(true);
  });
  it("rejects a resume with neither text nor PDF", () => {
    expect(ok({ kind: "resume" })).toBe(false);
    expect(ok({ kind: "resume", pdfBase64: "JVBERi0=" })).toBe(true);
  });
  it("accepts practice in a known area", () => {
    expect(ok({ kind: "practice", area: "System design" })).toBe(true);
  });
  it("rejects practice in an unknown area", () => {
    expect(ok({ kind: "practice", area: "Cooking" })).toBe(false);
  });
});

describe("generatedPlan", () => {
  const topic = { title: "Caching", area: "Performance", question: "How would you cache this?" };
  const plan = (n: number) => ({ title: "Senior Frontend", level: "Senior", techstack: ["React"], topics: Array(n).fill(topic) });
  it("rejects 5 topics when 6 are asked for", () => {
    expect(generatedPlan(6).safeParse(plan(5)).success).toBe(false);
    expect(generatedPlan(6).safeParse(plan(6)).success).toBe(true);
  });
});

describe("generatedFeedback", () => {
  const t = (index: number) => ({
    index, reached: true, score: 60, summary: "", answerQuote: "", weakPhrase: null,
    missing: "", followUps: [], stronger: "", startSec: null, endSec: null,
  });
  const fb = (topics: ReturnType<typeof t>[]) => ({
    verdict: "v",
    categoryScores: CATEGORY_NAMES.map((name) => ({ name, score: 60, comment: "" })),
    topics,
  });

  it("accepts a short topic list and normalizes it to n topics", () => {
    const parsed = generatedFeedback(6).parse(fb([t(0), t(3)]));
    const r = normalizeFeedback(parsed, 6);
    expect(r.kind === "scored" && r.topics.map((x) => x.reached)).toEqual([true, false, false, true, false, false]);
  });

  it("rejects an empty or too-long list", () => {
    expect(generatedFeedback(2).safeParse(fb([])).success).toBe(false);
    expect(generatedFeedback(2).safeParse(fb([t(0), t(1), t(1)])).success).toBe(false);
  });
});
