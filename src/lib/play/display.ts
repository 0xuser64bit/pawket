import type { GameId } from "./best";

export interface GameDisplay {
  id: GameId;
  name: string;
  line: string;
  unit: (score: number) => string;
}

export const GAMES: readonly GameDisplay[] = [
  { id: "catch", name: "Catch", line: "Treats fall. Move to catch them, and keep clear of the storm clouds.", unit: (n) => `${n} caught` },
  { id: "hop", name: "Hop", line: "Run the park path and jump what is in the way. It gets quicker.", unit: (n) => `${n} points` },
  { id: "copy", name: "Copy", line: "Your pet taps a pattern on a giant paw. Tap it back, one longer each time.", unit: (n) => `${n} copied` },
  { id: "pairs", name: "Pairs", line: "Twelve cards, six pairs from the wardrobe. Find them all, missing as little as you can.", unit: (n) => `${n} points` },
];

export function findGame(id: string): GameDisplay | undefined {
  return GAMES.find((game) => game.id === id);
}
