import { CareActionType, PetPersonality } from "./enums";

/**
 * What a pet is like, read from the care it has already received. This is a
 * presentation layer beside `badges.ts`: it derives words from the record and
 * never changes a vital, XP, a cooldown, a score or a stored field.
 */

export interface CareEntry {
  action: CareActionType;
}

export interface CarePattern {
  total: number;
  counts: Record<CareActionType, number>;
  dominant: CareActionType | null;
}

/** A tie is read in this order, so the same record always tells the same story. */
const ORDER = [CareActionType.Feed, CareActionType.Play, CareActionType.Groom, CareActionType.Rest] as const;

/** Fewer than this is not yet a pattern; it is simply a new pet. */
export const TELL_AFTER_CARES = 3;

export const CARE_OBJECT: Record<CareActionType, string> = {
  [CareActionType.Feed]: "the bowl",
  [CareActionType.Play]: "the red ball",
  [CareActionType.Groom]: "the brush",
  [CareActionType.Rest]: "the sunny spot",
};

export function carePattern(careLog: readonly CareEntry[]): CarePattern {
  const counts: Record<CareActionType, number> = {
    [CareActionType.Feed]: 0,
    [CareActionType.Play]: 0,
    [CareActionType.Groom]: 0,
    [CareActionType.Rest]: 0,
  };
  for (const entry of careLog) {
    if (entry.action in counts) counts[entry.action] += 1;
  }
  let dominant: CareActionType | null = null;
  for (const action of ORDER) {
    if (dominant === null || counts[action] > counts[dominant]) dominant = action;
  }
  return { total: careLog.length, counts, dominant: careLog.length === 0 ? null : dominant };
}

type Tell = (name: string) => string;

/**
 * One sentence that makes a temperament and a care pattern feel like a pet,
 * not a stat block. The object named is the one the pet has been choosing.
 */
const TELLS: Record<PetPersonality, Record<CareActionType, Tell>> = {
  [PetPersonality.Curious]: {
    [CareActionType.Feed]: (name) => `${name} follows anyone who might be holding the bowl.`,
    [CareActionType.Play]: (name) => `${name} is already at the door with the red ball before you sit down.`,
    [CareActionType.Groom]: (name) => `${name} leans into the brush, then pretends not to have.`,
    [CareActionType.Rest]: (name) => `${name} finds the sunniest patch of floor before you do.`,
  },
  [PetPersonality.Cozy]: {
    [CareActionType.Feed]: (name) => `${name} takes the long way to the bowl, in case it is a good dream.`,
    [CareActionType.Play]: (name) => `${name} bats the ball once, then decides the rug is the real game.`,
    [CareActionType.Groom]: (name) => `${name} turns into a warm puddle under the brush.`,
    [CareActionType.Rest]: (name) => `${name} has a genius for the warmest spot in the room.`,
  },
  [PetPersonality.Brave]: {
    [CareActionType.Feed]: (name) => `${name} keeps watch by the bowl, just in case.`,
    [CareActionType.Play]: (name) => `${name} brings the ball back even when it was not thrown.`,
    [CareActionType.Groom]: (name) => `${name} sits tall for the brush, then melts at the ears.`,
    [CareActionType.Rest]: (name) => `${name} sleeps in the sunny spot with one ear toward the door.`,
  },
  [PetPersonality.Mischief]: {
    [CareActionType.Feed]: (name) => `${name} checks the bowl twice, in case the first look missed something.`,
    [CareActionType.Play]: (name) => `${name} hides the ball, then blames the rug.`,
    [CareActionType.Groom]: (name) => `${name} treats the brush like a trap, and leans in anyway.`,
    [CareActionType.Rest]: (name) => `${name} naps in the sunny spot you were about to use.`,
  },
};

export interface TellInput {
  name: string;
  personality: PetPersonality;
  careLog: readonly CareEntry[];
}

/**
 * A pet's tell, or nothing before there is enough care to mean it. The line
 * depends only on the record; the same record always says the same thing.
 */
export function tellFor({ name, personality, careLog }: TellInput): string | null {
  const pattern = carePattern(careLog);
  if (pattern.total < TELL_AFTER_CARES || pattern.dominant === null) return null;
  return TELLS[personality][pattern.dominant](name);
}

/** The thing this pet has been choosing lately, in the same plain words. */
export function favouriteFor(careLog: readonly CareEntry[]): string | null {
  const pattern = carePattern(careLog);
  if (pattern.total < TELL_AFTER_CARES || pattern.dominant === null) return null;
  return CARE_OBJECT[pattern.dominant];
}
