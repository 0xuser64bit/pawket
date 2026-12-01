import { describe, expect, it } from "vitest";
import { TELL_AFTER_CARES, carePattern, favouriteFor, tellFor, type CareEntry } from "./traits";
import { CareActionType, PetPersonality } from "./enums";

const care = (...actions: CareActionType[]): CareEntry[] => actions.map((action) => ({ action }));
const ALL_ACTIONS = Object.values(CareActionType);
const ALL_PERSONALITIES = Object.values(PetPersonality);

describe("care pattern", () => {
  it("counts every care and keeps the fixed order for a tie", () => {
    const pattern = carePattern(care(CareActionType.Rest, CareActionType.Play, CareActionType.Play, CareActionType.Rest));
    expect(pattern.total).toBe(4);
    expect(pattern.counts).toEqual({
      [CareActionType.Feed]: 0,
      [CareActionType.Play]: 2,
      [CareActionType.Groom]: 0,
      [CareActionType.Rest]: 2,
    });
    // Feed, Play, Groom, Rest: Play comes before Rest.
    expect(pattern.dominant).toBe(CareActionType.Play);
  });

  it("has no dominant care for an empty log", () => {
    expect(carePattern([])).toEqual({
      total: 0,
      counts: {
        [CareActionType.Feed]: 0,
        [CareActionType.Play]: 0,
        [CareActionType.Groom]: 0,
        [CareActionType.Rest]: 0,
      },
      dominant: null,
    });
  });

  it("does not change the log it reads", () => {
    const log = care(CareActionType.Feed, CareActionType.Play);
    const before = structuredClone(log);
    carePattern(log);
    expect(log).toEqual(before);
  });
});

describe("a pet's tell", () => {
  it("waits until there is a pattern worth telling", () => {
    for (const personality of ALL_PERSONALITIES) {
      expect(tellFor({ name: "Pepper", personality, careLog: [] })).toBeNull();
      expect(tellFor({ name: "Pepper", personality, careLog: care(CareActionType.Feed, CareActionType.Play) })).toBeNull();
      expect(tellFor({ name: "Pepper", personality, careLog: care(...Array(TELL_AFTER_CARES).fill(CareActionType.Feed)) })).not.toBeNull();
    }
  });

  it("names the pet and the thing it keeps choosing, for every temperament", () => {
    const thing: Record<CareActionType, RegExp> = {
      [CareActionType.Feed]: /bowl/i,
      [CareActionType.Play]: /ball/i,
      [CareActionType.Groom]: /brush/i,
      [CareActionType.Rest]: /sun|warm/i,
    };
    for (const personality of ALL_PERSONALITIES) {
      for (const action of ALL_ACTIONS) {
        const line = tellFor({ name: "Pepper", personality, careLog: care(action, action, action) });
        expect(line).toContain("Pepper");
        expect(line).toMatch(thing[action]);
        expect(line).not.toMatch(/xp|level|streak|vital|score|\+\d/i);
      }
    }
  });

  it("reads a mixed log by its most frequent care, not its last one", () => {
    const line = tellFor({
      name: "Miso",
      personality: PetPersonality.Cozy,
      careLog: care(CareActionType.Play, CareActionType.Rest, CareActionType.Rest, CareActionType.Rest, CareActionType.Play),
    });
    expect(line).toContain("warmest spot");
  });

  it("is deterministic for the same record", () => {
    const input = { name: "Puff", personality: PetPersonality.Mischief, careLog: care(CareActionType.Groom, CareActionType.Groom, CareActionType.Groom) };
    expect(tellFor(input)).toBe(tellFor(input));
  });
});

describe("a pet's favourite thing", () => {
  it("is the object of the care it chooses most", () => {
    expect(favouriteFor(care(CareActionType.Play, CareActionType.Play, CareActionType.Play))).toBe("the red ball");
    expect(favouriteFor(care(CareActionType.Rest, CareActionType.Rest, CareActionType.Rest))).toBe("the sunny spot");
  });

  it("says nothing before a pattern exists", () => {
    expect(favouriteFor(care(CareActionType.Feed, CareActionType.Feed))).toBeNull();
  });
});
