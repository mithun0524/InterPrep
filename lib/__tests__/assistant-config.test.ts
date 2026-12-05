import { describe, expect, test } from "vitest";
import { assistantConfig } from "../vapi/assistant-config";

type Cfg = {
  maxDurationSeconds: number;
  artifactPlan: { recordingEnabled: boolean };
  model: {
    messages: { content: string }[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    tools: { type: string; async?: boolean; function: { name: string; parameters: any } }[];
  };
};
const cfg = (k: "interview" | "practice") => assistantConfig(k) as unknown as Cfg;

describe("assistantConfig", () => {
  test("time limits", () => {
    expect(cfg("interview").maxDurationSeconds).toBe(900);
    expect(cfg("practice").maxDurationSeconds).toBe(480);
  });
  test.each(["interview", "practice"] as const)("%s records and has next_topic", (k) => {
    const c = cfg(k);
    expect(c.artifactPlan.recordingEnabled).toBe(true);
    const t = c.model.tools.find((x) => x.function.name === "next_topic");
    expect(t?.type).toBe("function");
    expect(t?.function.parameters.properties.index.type).toBe("integer");
    const p = c.model.messages[0].content;
    expect(p).toContain("{{topics}}");
    expect(p).toContain("{{role}}");
    expect(p).toContain("at most 2 follow-up questions");
  });
});
