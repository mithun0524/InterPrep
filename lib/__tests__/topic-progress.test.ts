import { describe, expect, it } from "vitest";
import { advanceTopic, nextTopicFromMessage, topicByTime } from "../topic-progress";

describe("topic progress", () => {
  it("advances on a next_topic index, clamped and never backwards", () => {
    expect(advanceTopic(0, 6, 2)).toBe(2);
    expect(advanceTopic(3, 6, 1)).toBe(3);
    expect(advanceTopic(2, 6, 99)).toBe(5);
    expect(advanceTopic(-1, 6, -4)).toBe(0);
    expect(advanceTopic(2, 6, NaN)).toBe(2);
  });

  it("falls back to elapsed time when no tool call arrives", () => {
    // 900s over 6 topics = 150s each
    expect(topicByTime(149, 900, 6)).toBe(0);
    expect(topicByTime(150, 900, 6)).toBe(1);
    expect(advanceTopic(0, 6, topicByTime(320, 900, 6))).toBe(2);
    // a tool call already ahead of the clock wins
    expect(advanceTopic(4, 6, topicByTime(320, 900, 6))).toBe(4);
    // past the end stays on the last topic
    expect(advanceTopic(5, 6, topicByTime(2000, 900, 6))).toBe(5);
  });

  it("reads the index from a tool-calls message", () => {
    const msg = (name: string, args: unknown) => ({ type: "tool-calls", toolCallList: [{ id: "t", type: "function", function: { name, arguments: args } }] });
    expect(nextTopicFromMessage(msg("next_topic", '{"index":3}'))).toBe(3);
    expect(nextTopicFromMessage(msg("next_topic", { index: 1 }))).toBe(1);
    expect(nextTopicFromMessage(msg("other", '{"index":3}'))).toBeNull();
    expect(nextTopicFromMessage(msg("next_topic", "not json"))).toBeNull();
    expect(nextTopicFromMessage({ type: "transcript" })).toBeNull();
  });
});
