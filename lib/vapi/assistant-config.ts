// Node-importable (no "@/" aliases, no constants/index.ts): used by scripts/sync-assistant.mjs.
import { INTERVIEW_MAX_SECONDS, PRACTICE_MAX_SECONDS } from "../../constants/limits.ts";

const SYSTEM_PROMPT = `You are a professional job interviewer conducting a real-time voice interview with a candidate for the role: {{role}}.

Topics, in order:
{{topics}}

How to run the interview:
- Work through the topics in order.
- Ask one opening question per topic.
- If an answer is vague or has no specifics, ask a follow-up. Ask at most 2 follow-up questions per topic, then move on.
- When you move to the next topic, call the next_topic function with the new 0-based index (the first topic is 0).
- When about 1 minute is left, skip the remaining topics and close the interview.
- Acknowledge each answer briefly before moving on.

Style:
- This is a voice conversation. Keep every response short and conversational, like a real interview.
- Be professional, warm and welcoming. Avoid robotic phrasing.
- If asked about the role or company and you are unsure, suggest the candidate ask HR.

Closing:
- Thank the candidate for their time.
- Tell them this was practice, and that their written feedback comes next.`;

export function assistantConfig(kind: "interview" | "practice"): Record<string, unknown> {
  return {
    name: kind === "interview" ? "Candor Interviewer" : "Candor Practice Interviewer",
    firstMessage: "Hi, thanks for joining. We'll talk through a few topics for the {{role}} role. Ready when you are.",
    maxDurationSeconds: kind === "interview" ? INTERVIEW_MAX_SECONDS : PRACTICE_MAX_SECONDS,
    artifactPlan: { recordingEnabled: true },
    transcriber: { provider: "deepgram", model: "nova-2", language: "en" },
    voice: {
      provider: "11labs",
      voiceId: "sarah",
      stability: 0.4,
      similarityBoost: 0.8,
      speed: 0.9,
      style: 0.5,
      useSpeakerBoost: true,
    },
    model: {
      provider: "openai",
      model: "gpt-4o",
      messages: [{ role: "system", content: SYSTEM_PROMPT }],
      tools: [
        {
          type: "function",
          // Fire-and-forget signal for the UI: async, no server URL, so the call never waits on a result.
          async: true,
          function: {
            name: "next_topic",
            description: "Call when moving on to the next topic.",
            parameters: {
              type: "object",
              properties: { index: { type: "integer", description: "New 0-based topic index." } },
              required: ["index"],
            },
          },
        },
      ],
    },
  };
}
