import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
import { monthStartUtc, nextResetUtc } from "../usage";

describe("usage month maths", () => {
  it("monthStartUtc at end of month", () => {
    expect(monthStartUtc(new Date("2026-12-31T23:59:00Z")).toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });
  it("nextResetUtc rolls the year", () => {
    expect(nextResetUtc(new Date("2026-12-31T23:59:00Z")).toISOString()).toBe("2027-01-01T00:00:00.000Z");
  });
  it("monthStartUtc on the 1st", () => {
    expect(monthStartUtc(new Date("2026-03-01T00:00:00Z")).toISOString()).toBe("2026-03-01T00:00:00.000Z");
  });
});
