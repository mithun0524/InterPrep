// Pure topic-dot logic for the interview room.

// Move to `candidate` if it is ahead of `current`; clamped to the topic range, never backwards.
export function advanceTopic(current: number, count: number, candidate: number): number {
  if (!Number.isFinite(candidate) || count < 1) return current;
  return Math.max(current, Math.min(count - 1, Math.max(0, Math.floor(candidate))));
}

// Time fallback: topic i is due once elapsed passes i * maxSec / count.
export function topicByTime(elapsedSec: number, maxSec: number, count: number): number {
  if (count < 1 || maxSec <= 0) return 0;
  return Math.floor(elapsedSec / (maxSec / count));
}

// The `index` of a next_topic call in a Vapi `tool-calls` client message, or null.
// Arguments are typed as a JSON string but may arrive as an object.
export function nextTopicFromMessage(msg: unknown): number | null {
  const m = msg as { type?: string; toolCallList?: Array<{ function?: { name?: string; arguments?: unknown } }> };
  if (m?.type !== "tool-calls" || !Array.isArray(m.toolCallList)) return null;
  let found: number | null = null;
  for (const call of m.toolCallList) {
    if (call?.function?.name !== "next_topic") continue;
    let args = call.function.arguments;
    if (typeof args === "string") {
      try {
        args = JSON.parse(args);
      } catch {
        continue;
      }
    }
    const index = (args as { index?: unknown })?.index;
    if (typeof index === "number" && Number.isFinite(index)) found = Math.max(found ?? index, index);
  }
  return found;
}
