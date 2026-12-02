import { PetSpecies } from "@/lib/game/enums";
import { findGame, type GameDisplay } from "./display";

/**
 * A shareable card for a finished daily round. Everything on the card comes
 * from the player's own round, at their tap: the game, the score, the pet and
 * the UTC day. Nothing is stored, and the card is drawn only from these
 * inputs — a score never scaled anything, and the card keeps it that way.
 */

const MAX_NAME_BYTES = 24; // the program's own limit for a pet's name
const MAX_SCORE = 9_999;

export interface ScoreCardInput {
  game: GameDisplay;
  score: number;
  name: string;
  species: PetSpecies;
  day: string; // the UTC day the shared round belongs to
}

const DAY_SHAPE = /^\d{4}-\d{2}-\d{2}$/;

function isUtcDay(value: string): boolean {
  if (!DAY_SHAPE.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function plainName(raw: string): string | null {
  const name = raw.trim();
  if (name.length === 0) return null;
  // Control characters never belong in a name a player typed.
  if (/[\u0000-\u001f\u007f]/.test(name)) return null;
  if (new TextEncoder().encode(name).length > MAX_NAME_BYTES) return null;
  return name;
}

/** Reads a score card's inputs from a share URL's parameters, or nothing. */
export function parseScoreCard(params: URLSearchParams): ScoreCardInput | null {
  const game = findGame(params.get("game") ?? "");
  if (!game) return null;
  const rawScore = params.get("score");
  if (rawScore === null || rawScore === "") return null;
  const score = Number(rawScore);
  if (!Number.isInteger(score) || score < 0 || score > MAX_SCORE) return null;
  const name = plainName(params.get("name") ?? "");
  if (name === null) return null;
  const species = (Object.values(PetSpecies) as string[]).includes(params.get("species") ?? "")
    ? (params.get("species") as PetSpecies)
    : null;
  if (species === null) return null;
  const day = params.get("day") ?? "";
  if (!isUtcDay(day)) return null;
  return { game, score, name, species, day };
}

/** The URL of the card for one finished round, for the share sheet to fetch. */
export function scoreCardUrl(card: Omit<ScoreCardInput, "game"> & { game: GameDisplay }): string {
  const params = new URLSearchParams({
    game: card.game.id,
    score: String(card.score),
    name: card.name,
    species: card.species,
    day: card.day,
  });
  return `/api/play/card?${params.toString()}`;
}
