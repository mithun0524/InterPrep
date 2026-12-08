import { beforeEach, describe, expect, it, vi } from "vitest";

const m = vi.hoisted(() => ({
  user: { id: "u", name: "n", email: "e" },
  interview: null as Interview | null,
  existing: null as Feedback | null,
  call: null as unknown,
  fetchCall: vi.fn(),
  generateObject: vi.fn(),
  commit: vi.fn(),
  update: vi.fn(),
  batchSet: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/firebase/admin", () => ({
  db: {
    batch: () => ({ set: m.batchSet, update: vi.fn(), commit: m.commit }),
    collection: () => ({ doc: (id: string) => ({ id, update: m.update }) }),
  },
}));
vi.mock("@/lib/actions/auth.action", () => ({ getCurrentUser: async () => m.user }));
vi.mock("@/lib/interviews", () => ({
  getInterviewById: async () => m.interview,
  getFeedbackByInterviewId: async () => m.existing,
  getLatestInterview: async () => null,
}));
vi.mock("@/lib/vapi/call", async (orig) => ({
  ...(await orig<typeof import("@/lib/vapi/call")>()),
  fetchCall: m.fetchCall,
}));
vi.mock("ai", () => ({ generateObject: m.generateObject }));
vi.mock("@ai-sdk/google", () => ({ google: () => ({}) }));

import { createFeedback } from "@/lib/actions/general.action";

let n = 0;
const interview = (kind: SourceKind): Interview => ({
  id: `i${++n}`, // fresh id per test: failures are cached per interview id
  userId: "u",
  createdAt: "2026-12-01",
  title: "T",
  level: "Mid",
  source: { kind },
  topics: [{ title: "A", area: "Testing", question: "q" }],
  vapiCallId: "c1",
});
const ready = (assistantId: string | null) => ({
  ready: true,
  lines: [{ role: "user", text: "hi", startSec: 1 }],
  recordingUrl: null,
  durationSec: 60,
  startedAt: null,
  assistantId,
});

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NEXT_PUBLIC_VAPI_ASSISTANT_ID", "main");
  vi.stubEnv("NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID", "prac");
  m.existing = null;
});

describe("createFeedback", () => {
  it("returns success without Vapi or Gemini when feedback already exists", async () => {
    m.interview = interview("role");
    m.existing = { id: "f" } as Feedback;
    expect(await createFeedback({ interviewId: m.interview.id })).toEqual({ success: true });
    expect(m.fetchCall).not.toHaveBeenCalled();
    expect(m.generateObject).not.toHaveBeenCalled();
  });

  it("refuses a call from another assistant without calling Gemini", async () => {
    m.interview = interview("role");
    m.fetchCall.mockResolvedValue(ready("someone-else"));
    const res = await createFeedback({ interviewId: m.interview.id });
    expect(res).toMatchObject({ success: false, retry: false });
    expect(m.generateObject).not.toHaveBeenCalled();
  });

  it("refuses when the assistant env var is unset", async () => {
    vi.stubEnv("NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID", "");
    m.interview = interview("practice");
    m.fetchCall.mockResolvedValue(ready(""));
    expect(await createFeedback({ interviewId: m.interview.id })).toMatchObject({ success: false });
    expect(m.generateObject).not.toHaveBeenCalled();
  });

  it("scores a call from our practice assistant", async () => {
    m.interview = interview("practice");
    m.fetchCall.mockResolvedValue(ready("prac"));
    m.generateObject.mockResolvedValue({
      object: {
        verdict: "v",
        categoryScores: [{ name: "Communication", score: 70, comment: "" }],
        topics: [
          {
            index: 0, reached: true, score: 70, summary: "", answerQuote: "", weakPhrase: null,
            missing: "", followUps: [], stronger: "", startSec: null, endSec: null,
          },
        ],
      },
    });
    expect(await createFeedback({ interviewId: m.interview.id })).toEqual({ success: true });
    expect(m.generateObject).toHaveBeenCalledOnce();
    expect(m.commit).toHaveBeenCalledOnce();
    // Only fields something reads: no createdAt, no per-category comment.
    const doc = m.batchSet.mock.calls[0][1];
    expect(doc).not.toHaveProperty("createdAt");
    expect(doc.categoryScores).toEqual([{ name: "Communication", score: 70 }]);
  });

  it("stores nothing-answered on the interview and writes no feedback", async () => {
    m.interview = interview("role");
    m.fetchCall.mockResolvedValue(ready("main"));
    m.generateObject.mockResolvedValue({
      object: {
        verdict: "v",
        categoryScores: [{ name: "Communication", score: 0 }],
        topics: [
          {
            index: 0, reached: false, score: null, summary: "", answerQuote: "", weakPhrase: null,
            missing: "", followUps: [], stronger: "", startSec: null, endSec: null,
          },
        ],
      },
    });
    expect(await createFeedback({ interviewId: m.interview.id })).toMatchObject({ success: false, retry: false });
    expect(m.update).toHaveBeenCalledWith({ outcome: "nothing-answered", durationSec: 60 });
    expect(m.commit).not.toHaveBeenCalled();
  });

  it("answers a stored nothing-answered outcome without Vapi or Gemini", async () => {
    m.interview = { ...interview("role"), outcome: "nothing-answered" };
    expect(await createFeedback({ interviewId: m.interview.id })).toMatchObject({ success: false, retry: false });
    expect(m.fetchCall).not.toHaveBeenCalled();
    expect(m.generateObject).not.toHaveBeenCalled();
  });
});
