import { describe, expect, it } from "vitest";
import { GATHERING_LIMITS } from "@/lib/solana/program";
import { RITUALS, nextRitualStart, ritualFits } from "./rituals";

describe("guild ritual starters", () => {
  it("every starter fits the program's event limits", () => {
    for (const ritual of RITUALS) {
      expect(ritualFits(ritual), ritual.id).toBe(true);
      expect(ritual.title.length).toBeGreaterThanOrEqual(GATHERING_LIMITS.minTitle);
      expect(ritual.title.length).toBeLessThanOrEqual(GATHERING_LIMITS.maxTitle);
      expect(ritual.note.length).toBeLessThanOrEqual(GATHERING_LIMITS.maxNote);
    }
    expect(new Set(RITUALS.map((ritual) => ritual.id)).size).toBe(RITUALS.length);
  });

  it("finds the next Friday at 18:00 from a Wednesday", () => {
    expect(nextRitualStart(new Date(2026, 11, 2, 10, 0), 5, 18)).toBe("2026-12-04T18:00");
  });

  it("keeps today's time when it is still ahead", () => {
    expect(nextRitualStart(new Date(2026, 11, 4, 17, 0), 5, 18)).toBe("2026-12-04T18:00");
  });

  it("moves a time that has already passed to next week", () => {
    expect(nextRitualStart(new Date(2026, 11, 4, 19, 0), 5, 18)).toBe("2026-12-11T18:00");
  });

  it("handles Sunday as weekday zero", () => {
    expect(nextRitualStart(new Date(2026, 11, 2, 10, 0), 0, 17)).toBe("2026-12-06T17:00");
  });
});
