import { expect, it } from "vitest";
import { dayMonthUtc } from "../utils";

it("dayMonthUtc uses fixed short month names in UTC", () => {
  expect(dayMonthUtc("2026-09-05T12:00:00Z")).toBe("5 Sep");
  expect(dayMonthUtc("2026-12-31T23:30:00-02:00")).toBe("1 Jan");
});
