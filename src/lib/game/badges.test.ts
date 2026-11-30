import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { BADGES, badgesFor, newlyEarned, type BadgeRecord } from "./badges";
import { CareActionType } from "./enums";

const NOW = new Date("2026-11-30T12:00:00.000Z");
const DAY_MS = 86_400_000;
const born = (daysBeforeNow: number) => new Date(NOW.getTime() - daysBeforeNow * DAY_MS).toISOString();

const NEW: BadgeRecord = {
  xp: 0,
  lastActionAt: { [CareActionType.Feed]: null, [CareActionType.Play]: null, [CareActionType.Groom]: null, [CareActionType.Rest]: null },
  streak: { best: 0 },
  plays: 0,
  createdAt: born(3),
};
const AT = "2026-10-03T08:00:00.000Z";

describe("badges", () => {
  it("gives a new pet nothing", () => {
    expect(badgesFor(NEW, {}, NOW)).toEqual([]);
  });

  it("reads each sticker from the record", () => {
    const fed = { ...NEW, lastActionAt: { ...NEW.lastActionAt, [CareActionType.Feed]: AT } };
    expect(badgesFor(fed, {}, NOW)).toEqual(["first-meal"]);
    const everything = {
      xp: 1000,
      lastActionAt: { [CareActionType.Feed]: AT, [CareActionType.Play]: AT, [CareActionType.Groom]: AT, [CareActionType.Rest]: AT },
      streak: { best: 7 },
      plays: 10,
      createdAt: born(400),
    };
    expect(badgesFor(everything, { onChain: true, guild: true, waves: 10, gatherings: 1 }, NOW)).toEqual(BADGES.map((badge) => badge.id));
  });

  it("reads what others did with a pet on Solana: waves, and the gatherings it came to", () => {
    expect(badgesFor(NEW, { onChain: true, waves: 1 }, NOW)).toEqual(["on-the-record", "visited"]);
    expect(badgesFor(NEW, { onChain: true, waves: 10, gatherings: 2 }, NOW)).toEqual(["on-the-record", "visited", "popular", "gathering"]);
    expect(badgesFor(NEW, { waves: 0, gatherings: 0 }, NOW)).toEqual([]);
  });

  it("names what one care just earned, and nothing already had", () => {
    const fed = { ...NEW, lastActionAt: { ...NEW.lastActionAt, [CareActionType.Feed]: AT } };
    const allFour = {
      ...fed,
      xp: 100,
      lastActionAt: { [CareActionType.Feed]: AT, [CareActionType.Play]: AT, [CareActionType.Groom]: AT, [CareActionType.Rest]: null },
    };
    const rested = { ...allFour, xp: 110, lastActionAt: { ...allFour.lastActionAt, [CareActionType.Rest]: AT } };
    expect(newlyEarned(NEW, fed, {}, NOW).map((badge) => badge.id)).toEqual(["first-meal"]);
    expect(newlyEarned(allFour, rested, {}, NOW).map((badge) => badge.id)).toEqual(["sweet-dreams", "all-four"]);
    expect(newlyEarned(rested, rested, {}, NOW)).toEqual([]);
  });

  it("keeps a run of days once it has been run, whatever the streak is now", () => {
    expect(badgesFor({ ...NEW, streak: { best: 3 } }, {}, NOW)).toEqual(["three-days"]);
  });

  it("holds levels to the same math as the game", () => {
    expect(badgesFor({ ...NEW, xp: 99 }, {}, NOW)).not.toContain("growing-up");
    expect(badgesFor({ ...NEW, xp: 100 }, {}, NOW)).toContain("growing-up");
    expect(badgesFor({ ...NEW, xp: 400 }, {}, NOW)).toContain("best-friends");
  });

  it("earns the stickers of staying home on the day they are reached", () => {
    expect(badgesFor({ ...NEW, createdAt: born(29) }, {}, NOW)).not.toContain("one-month");
    expect(badgesFor({ ...NEW, createdAt: born(30) }, {}, NOW)).toContain("one-month");
    expect(badgesFor({ ...NEW, createdAt: born(99) }, {}, NOW)).not.toContain("hundred-days");
    expect(badgesFor({ ...NEW, createdAt: born(100) }, {}, NOW)).toEqual(
      expect.arrayContaining(["one-month", "hundred-days"]),
    );
    expect(badgesFor({ ...NEW, createdAt: born(364) }, {}, NOW)).not.toContain("one-year");
    expect(badgesFor({ ...NEW, createdAt: born(365) }, {}, NOW)).toContain("one-year");
  });

  it("keeps a date it cannot read at day zero, so nothing is lost", () => {
    expect(badgesFor({ ...NEW, createdAt: "not a date" }, {}, NOW)).toEqual([]);
  });

  it("has unique ids and a way to earn every one", () => {
    expect(new Set(BADGES.map((badge) => badge.id)).size).toBe(BADGES.length);
    for (const badge of BADGES) expect(badge.how).toMatch(/\.$/);
  });

  it("never reads a balance, a price or a token", () => {
    const source = fs.readFileSync(path.join(__dirname, "badges.ts"), "utf8");
    expect(source).not.toMatch(/from "@\/lib\/solana|lamports|balance|price/);
  });
});
