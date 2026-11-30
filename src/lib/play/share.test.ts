import { describe, expect, it } from "vitest";
import { parseScoreCard, scoreCardUrl } from "./share";

const params = (entries: Record<string, string>) => new URLSearchParams(entries);

const GOOD = params({ game: "hop", score: "120", name: "Scout", species: "luna_cat", day: "2026-11-30" });

describe("parseScoreCard", () => {
  it("reads a finished round", () => {
    expect(parseScoreCard(GOOD)).toMatchObject({ game: { id: "hop" }, score: 120, name: "Scout", species: "luna_cat", day: "2026-11-30" });
  });

  it("refuses a game it does not know", () => {
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), game: "minesweeper" }))).toBeNull();
    expect(parseScoreCard(new URLSearchParams())).toBeNull();
  });

  it("refuses a score that is not a whole number in range", () => {
    for (const score of ["", "-1", "0.5", "10000", "abc", "999999999999999999"]) {
      expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), score }))).toBeNull();
    }
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), score: "9999" }))).not.toBeNull();
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), score: "0" }))).not.toBeNull();
  });

  it("takes the pet's name at the program's own limit, and no further", () => {
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), name: "  Mochi  " }))?.name).toBe("Mochi");
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), name: "" }))).toBeNull();
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), name: "a".repeat(25) }))).toBeNull();
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), name: "🌸".repeat(6) }))).not.toBeNull();
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), name: "🌸".repeat(7) }))).toBeNull();
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), name: "Scout\u0007" }))).toBeNull();
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), name: " Scout \n" }))?.name).toBe("Scout");
  });

  it("refuses a species that is not one of ours", () => {
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), species: "Dragon" }))).toBeNull();
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), species: "moss_pup" }))).toMatchObject({ species: "moss_pup" });
  });

  it("refuses a day that is not a real UTC day", () => {
    for (const day of ["2026-02-30", "2026-02-29", "11-30-2026", "today", ""]) {
      expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), day }))).toBeNull();
    }
    expect(parseScoreCard(params({ ...Object.fromEntries(GOOD), day: "2024-02-29" }))).not.toBeNull();
  });
});

describe("scoreCardUrl", () => {
  it("round-trips through the parser", () => {
    const game = parseScoreCard(GOOD)!;
    const url = scoreCardUrl({ ...game, game: game.game });
    const fromUrl = parseScoreCard(new URL(url, "https://pawket.world").searchParams);
    expect(fromUrl).toEqual(game);
  });
});
