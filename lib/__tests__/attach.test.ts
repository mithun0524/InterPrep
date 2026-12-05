import { describe, expect, it } from "vitest";
import { acceptCall } from "../schemas";

describe("acceptCall", () => {
  it("acceptCall rejects a second call id", () => {
    expect(acceptCall({ vapiCallId: "a" }, "b", 0)).toEqual({ ok: false, reason: "already-started" });
  });
  it("accepts the same call id again (idempotent retry)", () => {
    expect(acceptCall({ vapiCallId: "a" }, "a", 3)).toEqual({ ok: true });
  });
  it("refuses a new call at the monthly limit", () => {
    expect(acceptCall({}, "a", 3)).toEqual({ ok: false, reason: "limit" });
  });
  it("accepts a new call under the limit", () => {
    expect(acceptCall({}, "a", 2)).toEqual({ ok: true });
  });
});
