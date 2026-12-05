import { describe, expect, it } from "vitest";
import { formatTranscript, normalizeFeedback } from "../feedback";

const NAMES = ["Communication", "Technical knowledge", "Problem solving", "Cultural fit", "Confidence & clarity"] as const;
const cats = (scores: number[]) => NAMES.map((name, i) => ({ name, score: scores[i], comment: "c" }));
const topic = (o: Record<string, unknown> = {}) => ({
  index: 0, reached: true, score: 70, summary: "s", answerQuote: "I used a cache", weakPhrase: null,
  missing: "m", followUps: [{ question: "q", handledWell: true, note: "n" }], stronger: "st",
  startSec: 5, endSec: 40, ...o,
});
const raw = (topics: ReturnType<typeof topic>[], scores = [70, 70, 70, 70, 70]) => ({ verdict: "v", categoryScores: cats(scores), topics });
const scored = (r: ReturnType<typeof normalizeFeedback>) => {
  if (r.kind !== "scored") throw new Error("expected scored");
  return r;
};

describe("normalizeFeedback", () => {
  it("clamps and rounds scores", () => {
    const r = scored(normalizeFeedback(raw([topic({ score: 140 }), topic({ index: 1, score: -5 }), topic({ index: 2, score: 71.6 })], [140, -5, 71.6, 50, 50])));
    expect(r.topics.map((t) => t.score)).toEqual([100, 0, 72]);
    expect(r.categoryScores.map((c) => c.score)).toEqual([100, 0, 72, 50, 50]);
  });
  it("totals the rounded mean of category scores", () => {
    expect(scored(normalizeFeedback(raw([topic()], [80, 70, 60, 91, 50]))).totalScore).toBe(70);
  });
  it("drops a weakPhrase that is not a case-sensitive substring", () => {
    const r = scored(normalizeFeedback(raw([topic({ weakPhrase: "a cache" }), topic({ index: 1, weakPhrase: "A Cache" })])));
    expect(r.topics.map((t) => t.weakPhrase)).toEqual(["a cache", null]);
  });
  it("excludes unreached topics", () => {
    const r = scored(normalizeFeedback(raw([topic(), topic({ index: 1, reached: false })])));
    expect(r.topics[1]).toMatchObject({ reached: false, score: null, followUps: [], startSec: null, endSec: null });
  });
  it("treats a reached topic without a score as not reached", () => {
    const r = scored(normalizeFeedback(raw([topic(), topic({ index: 1, score: null })])));
    expect(r.topics[1].reached).toBe(false);
    expect(normalizeFeedback(raw([topic({ score: null })]))).toEqual({ kind: "nothing-answered" });
  });
  it("detects nothing answered", () => {
    expect(normalizeFeedback(raw([topic({ reached: false }), topic({ index: 1, reached: false })]))).toEqual({ kind: "nothing-answered" });
  });
  it("sorts by index, drops out-of-range and duplicate indexes", () => {
    const r = scored(normalizeFeedback(raw([topic({ index: 1, summary: "b" }), topic({ index: 0, summary: "a" }), topic({ index: 1, summary: "dup" }), topic({ index: 9 })]), 2));
    expect(r.topics.map((t) => t.summary)).toEqual(["a", "b"]);
  });
  it("fills a topic Gemini left out as not reached", () => {
    const r = scored(normalizeFeedback(raw([topic({ index: 0 })]), 2));
    expect(r.topics[1]).toMatchObject({ index: 1, reached: false, score: null });
  });
});

describe("formatTranscript", () => {
  it("labels roles with mm:ss", () => {
    expect(formatTranscript([{ role: "assistant", text: "Hi", startSec: 0 }, { role: "user", text: "Yo", startSec: 125.4 }]))
      .toBe("[00:00] Interviewer: Hi\n[02:05] You: Yo");
  });
  it("keeps the most recent lines under the caps", () => {
    const lines = Array.from({ length: 500 }, (_, i) => ({ role: "user" as const, text: `l${i}`, startSec: i }));
    const out = formatTranscript(lines).split("\n");
    expect(out).toHaveLength(400);
    expect(out[399]).toContain("l499");
  });
});
