import { describe, expect, it } from "vitest";
import { IDLE_NOTE_AFTER_MS, idleNote } from "./idle";
import { PetPersonality } from "@/lib/game/enums";

const HOUR = 3_600_000;

const note = (personality: PetPersonality, hours: number, name = "Scout") =>
  idleNote({ name, personality, awayMs: hours * HOUR });

describe("idleNote", () => {
  it("says nothing about a short absence", () => {
    expect(note(PetPersonality.Curious, 0)).toBeNull();
    expect(note(PetPersonality.Mischief, 3)).toBeNull();
    expect(idleNote({ name: "Scout", personality: PetPersonality.Cozy, awayMs: IDLE_NOTE_AFTER_MS - 1 })).toBeNull();
  });

  it("speaks from the first absence that earned it", () => {
    expect(note(PetPersonality.Curious, 4)).toContain("While you were out, Scout");
    expect(note(PetPersonality.Curious, 11)).toContain("While you were out, Scout");
  });

  it("changes the story as the absence grows", () => {
    expect(note(PetPersonality.Curious, 5)).toContain("inspected every corner");
    expect(note(PetPersonality.Curious, 20)).toContain("While you were away, Scout");
    expect(note(PetPersonality.Curious, 72)).toContain("While you were gone, Scout");
  });

  it("tells it in the pet's own temperament", () => {
    for (const personality of Object.values(PetPersonality)) {
      expect(note(personality, 8)).toContain("While you were out, Scout");
      expect(note(personality, 8)).not.toEqual(note(personality === PetPersonality.Mischief ? PetPersonality.Brave : PetPersonality.Mischief, 8));
    }
  });

  it("always names the pet, never touches a record", () => {
    for (const personality of Object.values(PetPersonality)) {
      for (const hours of [4, 12, 48]) {
        const line = note(personality, hours, "Mochi");
        expect(line).toContain("Mochi");
        expect(line).toMatch(/[.!]$/);
      }
    }
  });

  it("lets the season speak in the pet's own temperament", () => {
    for (const personality of Object.values(PetPersonality)) {
      const winter = idleNote({ name: "Scout", personality, awayMs: 8 * HOUR, season: "winter" });
      const autumn = idleNote({ name: "Scout", personality, awayMs: 8 * HOUR, season: "autumn" });
      expect(winter).toContain("Scout");
      expect(winter).toMatch(/snow|warmest corner/i);
      expect(autumn).toContain("Scout");
      expect(autumn).toMatch(/leaf|leaves|wind|sun/i);
      expect(winter).not.toBe(autumn);
    }
  });

  it("still says nothing about a short absence in a season", () => {
    expect(idleNote({ name: "Scout", personality: PetPersonality.Cozy, awayMs: 3 * HOUR, season: "winter" })).toBeNull();
  });

  it("is deterministic for the same season and temperament", () => {
    const input = { name: "Scout", personality: PetPersonality.Mischief, awayMs: 8 * HOUR, season: "winter" as const };
    expect(idleNote(input)).toBe(idleNote(input));
  });
});
