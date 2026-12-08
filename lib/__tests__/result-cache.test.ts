import { describe, expect, it } from "vitest";
import { cacheGet, cachePut, type Cached } from "../result-cache";

describe("result cache", () => {
  it("returns a value until its ttl passes", () => {
    const m = new Map<string, Cached<string>>();
    cachePut(m, "a", "x", 1000, 0);
    expect(cacheGet(m, "a", 999)).toBe("x");
    expect(cacheGet(m, "a", 1000)).toBeUndefined();
    expect(cacheGet(m, "b", 0)).toBeUndefined();
  });

  it("prunes expired entries on write", () => {
    const m = new Map<string, Cached<string>>();
    cachePut(m, "a", "x", 10, 0);
    cachePut(m, "b", "y", 3600, 0);
    cachePut(m, "c", "z", 10, 50);
    expect([...m.keys()]).toEqual(["b", "c"]);
  });
});
