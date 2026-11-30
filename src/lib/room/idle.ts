import { PetPersonality } from "@/lib/game/enums";

/**
 * What a pet got up to while its player was away. Derived from the time away
 * and the pet's temperament, in plain words; a moment of story, never a
 * change to any record. A pet that was not left alone long enough says
 * nothing.
 */

const HOUR_MS = 3_600_000;

/** The shortest absence that earns a word about it. */
export const IDLE_NOTE_AFTER_MS = 4 * HOUR_MS;

type NoteLine = (name: string) => string;

const NOTES: Record<PetPersonality, [NoteLine, NoteLine, NoteLine]> = {
  // An afternoon away: four to twelve hours.
  [PetPersonality.Curious]: [
    (name) => `While you were out, ${name} inspected every corner and settled by the window.`,
    // A day or two: twelve to forty-eight hours.
    (name) => `While you were away, ${name} watched the window and counted what went by.`,
    // Too long: two days or more.
    (name) => `While you were gone, ${name} kept the room, mostly from the windowsill.`,
  ],
  [PetPersonality.Cozy]: [
    (name) => `While you were out, ${name} napped in the warm spot by the bed.`,
    (name) => `While you were away, ${name} made a nest of the rug and waited there.`,
    (name) => `While you were gone, ${name} slept a lot, and waited by the door a little.`,
  ],
  [PetPersonality.Brave]: [
    (name) => `While you were out, ${name} kept watch at the door, then dozed off.`,
    (name) => `While you were away, ${name} patrolled the room and guarded the bowl.`,
    (name) => `While you were gone, ${name} held the fort. The room is exactly as you left it.`,
  ],
  [PetPersonality.Mischief]: [
    (name) => `While you were out, ${name} unrolled a bit of paper and pretended not to.`,
    (name) => `While you were away, ${name} hid something. They will not say what.`,
    (name) => `While you were gone, ${name} planned something. The evidence is nowhere.`,
  ],
};

export interface IdleNoteInput {
  name: string;
  /** How long the player was away, in milliseconds. */
  awayMs: number;
  personality: PetPersonality;
}

/**
 * One line about the pet's time alone, or nothing when the absence was too
 * short to be a story. The line depends only on the inputs, never on chance.
 */
export function idleNote({ name, awayMs, personality }: IdleNoteInput): string | null {
  if (awayMs < IDLE_NOTE_AFTER_MS) return null;
  const bucket = awayMs >= 48 * HOUR_MS ? 2 : awayMs >= 12 * HOUR_MS ? 1 : 0;
  return NOTES[personality][bucket](name);
}
