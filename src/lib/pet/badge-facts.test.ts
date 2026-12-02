import { describe, expect, it } from "vitest";
import { CareActionType, PetPersonality, PetSpecies } from "@/lib/game/enums";
import type { PetOnChain } from "@/lib/solana/accounts";
import { badgeFacts } from "./badge-facts";

const NOW = new Date("2026-12-01T12:00:00.000Z");
const DAY = 86_400_000;

function pet(daysOld: number, lastActiveDay: number, streak = 3): PetOnChain {
  const address = "4tRrTMvVN2qFyEnUcCTTCUUUTvK4rctgbLdhLdEMSMvf";
  return {
    pet: {
      address,
      owner: "owner",
      name: "Miso",
      species: PetSpecies.LunaCat,
      personality: PetPersonality.Cozy,
      birthTimestamp: Math.floor((NOW.getTime() - daysOld * DAY) / 1000),
      level: 1,
      xp: 0,
      stats: { hunger: 70, happiness: 70, energy: 70, hygiene: 70 },
      statsUpdatedAt: Math.floor(NOW.getTime() / 1000),
      lastCareAt: { [CareActionType.Feed]: 0, [CareActionType.Play]: 0, [CareActionType.Groom]: 0, [CareActionType.Rest]: 0 },
      wearing: 0,
    },
    passport: {
      address: "passport",
      pet: address,
      owner: "owner",
      eventCount: 33,
      careCount: 32,
      plays: 4,
      streak,
      bestStreak: 7,
      lastActiveDay,
      lastPlayDay: 0,
      recent: [],
    },
    member: null,
  } as unknown as PetOnChain;
}

const today = Math.floor(NOW.getTime() / DAY);

describe("the live badge's words", () => {
  it("carries the pet's mood, day, stage, run and cares", () => {
    expect(badgeFacts(pet(55, today), NOW)).toEqual({
      level: 1,
      mood: "Happy",
      day: "Day 56",
      stage: "Homegrown",
      run: "3-day run",
      cares: "32 cares",
      best: "7-day best run",
    });
  });

  it("does not call yesterday's run today's run", () => {
    expect(badgeFacts(pet(400, today - 1), NOW)).toMatchObject({
      day: "Day 401",
      stage: "Old friend",
      run: "3-day run, waiting for today",
    });
  });

  it("says so when there is no run at all", () => {
    expect(badgeFacts(pet(2, today - 10, 0), NOW).run).toBe("No run today");
  });

  it("uses one care in the singular", () => {
    const one = pet(2, today);
    one.passport.careCount = 1;
    expect(badgeFacts(one, NOW).cares).toBe("1 care");
  });
});
