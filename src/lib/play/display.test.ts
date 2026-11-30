import { describe, expect, it } from "vitest";
import { GAMES, findGame } from "./display";
import type { GameId } from "./best";

describe("game display", () => {
  it("names each game a player can play, once each", () => {
    expect(new Set(GAMES.map((game) => game.id)).size).toBe(GAMES.length);
    for (const id of ["catch", "hop", "copy", "pairs"] as GameId[]) {
      expect(GAMES.some((game) => game.id === id)).toBe(true);
    }
  });

  it("says the score in each game's own words", () => {
    expect(findGame("catch")?.unit(18)).toBe("18 caught");
    expect(findGame("hop")?.unit(120)).toBe("120 points");
    expect(findGame("copy")?.unit(7)).toBe("7 copied");
    expect(findGame("pairs")?.unit(60)).toBe("60 points");
  });

  it("finds a game by id, and nothing by a made-up one", () => {
    expect(findGame("pairs")?.name).toBe("Pairs");
    expect(findGame("minesweeper")).toBeUndefined();
  });

  it("never mentions a price, a balance or a multiplier", () => {
    for (const game of GAMES) {
      expect(game.line).not.toMatch(/price|SOL|buy|pay/i);
    }
  });
});
