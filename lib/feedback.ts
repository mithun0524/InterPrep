// Pure: no Firebase imports, so tests load it without credentials.
import type { z } from "zod";

import type { generatedFeedback } from "@/lib/schemas";

type Raw = z.infer<ReturnType<typeof generatedFeedback>>;

const clamp = (n: number) => Math.round(Math.min(100, Math.max(0, n)));

export type Normalized =
  | { kind: "scored"; totalScore: number; categoryScores: Raw["categoryScores"]; verdict: string; topics: TopicFeedback[] }
  | { kind: "nothing-answered" };

const unreached = (index: number): TopicFeedback => ({
  index, reached: false, score: null, summary: "", answerQuote: "", weakPhrase: null,
  missing: "", followUps: [], stronger: "", startSec: null, endSec: null,
});

// n = number of interview topics; defaults to what the model returned.
export function normalizeFeedback(raw: Raw, n = raw.topics.length): Normalized {
  const byIndex = new Map<number, TopicFeedback>();
  for (const t of raw.topics) {
    if (t.index < 0 || t.index >= n || byIndex.has(t.index)) continue;
    byIndex.set(
      t.index,
      t.reached
        ? { ...t, reached: t.score !== null, score: t.score === null ? null : clamp(t.score), weakPhrase: t.weakPhrase && t.answerQuote.includes(t.weakPhrase) ? t.weakPhrase : null }
        : unreached(t.index)
    );
  }
  // A topic the model skipped shows as "Not reached" rather than vanishing.
  const topics = Array.from({ length: n }, (_, i) => byIndex.get(i) ?? unreached(i));
  if (!topics.some((t) => t.reached)) return { kind: "nothing-answered" };

  const categoryScores = raw.categoryScores.map((c) => ({ name: c.name, score: clamp(c.score) }));
  const totalScore = Math.round(categoryScores.reduce((s, c) => s + c.score, 0) / categoryScores.length);
  return { kind: "scored", totalScore, categoryScores, verdict: raw.verdict, topics };
}

const MAX_LINES = 400;
const MAX_CHARS = 60_000;
const mmss = (s: number) => {
  const t = Math.max(0, Math.floor(s));
  return `${String(Math.floor(t / 60)).padStart(2, "0")}:${String(t % 60).padStart(2, "0")}`;
};

// Caps keep one call from running up the model bill; the most recent lines survive a trim.
export function formatTranscript(lines: { role: "assistant" | "user"; text: string; startSec: number }[]): string {
  let out = lines
    .slice(-MAX_LINES)
    .map((l) => `[${mmss(l.startSec)}] ${l.role === "user" ? "You" : "Interviewer"}: ${l.text}`)
    .join("\n");
  if (out.length > MAX_CHARS) out = out.slice(-MAX_CHARS);
  return out;
}
