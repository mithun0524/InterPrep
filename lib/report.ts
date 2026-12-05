// Pure helpers for the report screen (kept here so they can be unit tested).

// Lowest-scored reached topic; ties go to the earlier topic. Null when nothing was reached.
export function weakestReached(topics: TopicFeedback[]): TopicFeedback | null {
  let weakest: TopicFeedback | null = null;
  for (const t of [...topics].sort((a, b) => a.index - b.index)) {
    if (!t.reached || t.score === null) continue;
    if (!weakest || t.score < (weakest.score as number)) weakest = t;
  }
  return weakest;
}

// Splits text around the first occurrence of phrase, for a <mark>. Null when there is nothing to mark.
export function splitMark(text: string, phrase: string | null): [string, string, string] | null {
  if (!phrase) return null;
  const at = text.indexOf(phrase);
  if (at < 0) return null;
  return [text.slice(0, at), phrase, text.slice(at + phrase.length)];
}

// 42 -> "0:42", 190 -> "3:10".
export function clock(sec: number) {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

// Mean loudness (mean |sample|) of a channel in `bars` buckets, scaled so the loudest bucket is 1.
export function peaksOf(samples: Float32Array, bars: number): number[] {
  const size = Math.max(1, Math.floor(samples.length / bars));
  const out: number[] = [];
  for (let b = 0; b < bars; b++) {
    let sum = 0;
    const start = b * size;
    const end = Math.min(samples.length, start + size);
    for (let i = start; i < end; i++) sum += Math.abs(samples[i]);
    out.push(end > start ? sum / (end - start) : 0);
  }
  const top = Math.max(...out) || 1;
  return out.map((v) => v / top);
}
