import { describe, expect, it } from "vitest";
import { playedToday } from "./today";

const now = new Date("2026-12-01T10:00:00.000Z");

describe("a guild's daily round", () => {
  it("counts a round recorded today, in UTC", () => {
    expect(playedToday({ lastDailyPlayDay: "2026-12-01" }, now)).toBe(true);
    expect(playedToday({ lastDailyPlayDay: "2026-11-30" }, now)).toBe(false);
  });

  it("does not count a pet that has never played", () => {
    expect(playedToday({ lastDailyPlayDay: null }, now)).toBe(false);
  });

  it("turns over with the UTC day", () => {
    expect(playedToday({ lastDailyPlayDay: "2026-12-01" }, new Date("2026-12-02T00:00:01.000Z"))).toBe(false);
  });
});
