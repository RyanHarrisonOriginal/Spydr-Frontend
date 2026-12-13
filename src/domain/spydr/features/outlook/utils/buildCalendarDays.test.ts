import { describe, expect, it } from "vitest";
import { buildCalendarDays } from "./buildCalendarDays";

describe("buildCalendarDays", () => {
  it("builds a Sunday-start grid that contains the whole month", () => {
    const now = new Date(2026, 11, 13, 9, 0, 0);
    const days = buildCalendarDays(new Date(2026, 11, 1), now);

    expect(days.length % 7).toBe(0);
    expect(days[0]?.key).toBe("2026-11-29");
    expect(days.at(-1)?.key).toBe("2027-01-02");
    expect(days.filter((day) => day.inMonth)).toHaveLength(31);
    expect(days.find((day) => day.key === "2026-12-01")?.inMonth).toBe(true);
    expect(days.find((day) => day.key === "2026-12-13")?.isToday).toBe(true);
    expect(days.find((day) => day.key === "2026-12-01")?.isToday).toBe(false);
  });
});
