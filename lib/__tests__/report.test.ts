import { describe, expect, it } from "vitest";
import { clock, peaksOf, splitMark, weakestReached } from "../report";

const t = (index: number, score: number | null): TopicFeedback => ({
  index,
  reached: score !== null,
  score,
  summary: "",
  answerQuote: "",
  weakPhrase: null,
  missing: "",
  followUps: [],
  stronger: "",
  startSec: null,
  endSec: null,
});

describe("report helpers", () => {
  it("picks the lowest reached topic, skipping unreached, earliest on ties", () => {
    expect(weakestReached([t(0, 84), t(1, 58), t(2, null), t(3, 58)])?.index).toBe(1);
    expect(weakestReached([t(3, 40), t(0, 40)])?.index).toBe(0);
    expect(weakestReached([t(0, null), t(1, null)])).toBeNull();
    expect(weakestReached([])).toBeNull();
  });

  it("marks the first occurrence only", () => {
    expect(splitMark("a fine b fine", "fine")).toEqual(["a ", "fine", " b fine"]);
    expect(splitMark("abc", "zz")).toBeNull();
    expect(splitMark("abc", null)).toBeNull();
    expect(splitMark("abc", "")).toBeNull();
  });

  it("formats clock times", () => {
    expect(clock(42)).toBe("0:42");
    expect(clock(190.9)).toBe("3:10");
    expect(clock(-3)).toBe("0:00");
  });

  it("scales peaks to the loudest bucket", () => {
    const [a, b] = peaksOf(new Float32Array([0.1, -0.5, 0.25, 0.2]), 2);
    expect(a).toBe(1);
    expect(b).toBeCloseTo(0.75, 5);
    expect(peaksOf(new Float32Array(4), 2)).toEqual([0, 0]);
  });
});
