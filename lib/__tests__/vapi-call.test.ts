import { afterEach, describe, expect, it, vi } from "vitest";
import fixture from "./fixtures/vapi-call-ended.json";

vi.mock("server-only", () => ({}));
import { fetchCall, isOurAssistant, parseCall } from "@/lib/vapi/call";

describe("parseCall", () => {
  it("parses an ended call", () => {
    expect(parseCall(fixture)).toEqual({
      ready: true,
      lines: [
        { role: "assistant", text: "Hi, ready to start?", startSec: 1.2 },
        { role: "user", text: "Yes.", startSec: 6.5 },
      ],
      recordingUrl: "https://example.com/rec.wav",
      durationSec: 331,
      startedAt: "2026-12-05T10:00:00.000Z",
      assistantId: null,
    });
  });

  it("reads assistantId", () => {
    expect(parseCall({ ...fixture, assistantId: "asst_1" })).toMatchObject({ ready: true, assistantId: "asst_1" });
  });

  it("reads top-level messages and recordingUrl", () => {
    const r = parseCall({
      status: "ended",
      recordingUrl: "u",
      messages: [{ role: "assistant", message: "a", secondsFromStart: 2.4 }],
    });
    expect(r).toMatchObject({ ready: true, recordingUrl: "u", durationSec: 2 });
  });

  it("prefers artifact.recording.mono.combinedUrl", () => {
    const r = parseCall({
      status: "ended",
      artifact: {
        recording: { mono: { combinedUrl: "new" } },
        recordingUrl: "old",
        messages: [{ role: "user", message: "a", secondsFromStart: 1 }],
      },
    });
    expect(r).toMatchObject({ ready: true, recordingUrl: "new" });
  });

  it("falls back to the last line for duration without timestamps", () => {
    const r = parseCall({
      status: "ended",
      messages: [
        { role: "bot", message: "a", secondsFromStart: 1 },
        { role: "user", message: "b", secondsFromStart: 41.6 },
      ],
    });
    expect(r).toMatchObject({ ready: true, durationSec: 42, startedAt: null });
  });

  it("marks not-ready calls", () => {
    expect(parseCall({ status: "in-progress" })).toEqual({ ready: false });
    expect(parseCall({ status: "ended", messages: [] })).toEqual({ ready: false });
  });

  it("rejects garbage", () => {
    expect(parseCall(null)).toEqual({ ready: false });
    expect(parseCall("x")).toEqual({ ready: false });
  });
});

describe("fetchCall", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  const res = (status: number, body: unknown = {}) =>
    ({ ok: status >= 200 && status < 300, status, json: async () => body }) as Response;

  it("throws without a key", async () => {
    vi.stubEnv("VAPI_PRIVATE_KEY", "");
    await expect(fetchCall("c")).rejects.toThrow(/VAPI_PRIVATE_KEY/);
  });

  it("retries 404 and not-ready until ready", async () => {
    vi.stubEnv("VAPI_PRIVATE_KEY", "k");
    const f = vi
      .fn()
      .mockResolvedValueOnce(res(404))
      .mockResolvedValueOnce(res(200, { status: "in-progress" }))
      .mockResolvedValueOnce(res(200, fixture));
    vi.stubGlobal("fetch", f);
    const r = await fetchCall("c", { delayMs: 0 });
    expect(r.ready).toBe(true);
    expect(f).toHaveBeenCalledTimes(3);
    expect(f.mock.calls[0][0]).toBe("https://api.vapi.ai/call/c");
    expect(f.mock.calls[0][1].headers.Authorization).toBe("Bearer k");
  });

  it("returns ready:false when tries run out", async () => {
    vi.stubEnv("VAPI_PRIVATE_KEY", "k");
    const f = vi.fn().mockResolvedValue(res(404));
    vi.stubGlobal("fetch", f);
    expect(await fetchCall("c", { tries: 2, delayMs: 0 })).toEqual({ ready: false });
    expect(f).toHaveBeenCalledTimes(2);
  });

  it("throws on other non-2xx", async () => {
    vi.stubEnv("VAPI_PRIVATE_KEY", "k");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(res(500)));
    await expect(fetchCall("c", { delayMs: 0 })).rejects.toThrow(/500/);
  });
});

describe("isOurAssistant", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("matches the interview or practice assistant by source kind", () => {
    vi.stubEnv("NEXT_PUBLIC_VAPI_ASSISTANT_ID", "main");
    vi.stubEnv("NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID", "prac");
    expect(isOurAssistant("main", "job")).toBe(true);
    expect(isOurAssistant("prac", "practice")).toBe(true);
  });

  it("rejects a mismatch", () => {
    vi.stubEnv("NEXT_PUBLIC_VAPI_ASSISTANT_ID", "main");
    vi.stubEnv("NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID", "prac");
    expect(isOurAssistant("prac", "role")).toBe(false);
    expect(isOurAssistant("main", "practice")).toBe(false);
    expect(isOurAssistant("other", "resume")).toBe(false);
    expect(isOurAssistant(null, "job")).toBe(false);
  });

  it("fails closed when the env var is unset", () => {
    vi.stubEnv("NEXT_PUBLIC_VAPI_ASSISTANT_ID", "");
    vi.stubEnv("NEXT_PUBLIC_VAPI_PRACTICE_ASSISTANT_ID", "");
    expect(isOurAssistant("", "job")).toBe(false);
    expect(isOurAssistant(null, "practice")).toBe(false);
  });
});
