import { describe, expect, it } from "vitest";
import { createInterviewInput, generatedPlan } from "../schemas";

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
