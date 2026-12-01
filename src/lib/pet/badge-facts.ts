import { lifeStageView } from "@/lib/game/lifestage";
import { MOOD_LABEL } from "@/lib/game/appearance";
import { projectGuestPet, streakAsOf } from "@/lib/guest/pet";
import { toCompanionRecord, type PetOnChain } from "@/lib/solana/accounts";

/**
 * The words on a pet's live badge. They are derived at request time from the
 * same record the Passport reads, so the badge can show today's mood and run
 * without storing either.
 */
export interface BadgeFacts {
  level: number;
  mood: string;
  day: string | null;
  stage: string | null;
  run: string;
  cares: string;
  best: string | null;
}

export function badgeFacts(onChain: PetOnChain, now: Date = new Date()): BadgeFacts {
  const record = toCompanionRecord(onChain);
  const projected = projectGuestPet(record, now);
  const streak = streakAsOf(record.streak, now);
  const life = lifeStageView(record.createdAt, now);
  const cares = onChain.passport.careCount;
  const bestStreak = onChain.passport.bestStreak;
  const run = streak.count === 0
    ? "No run today"
    : streak.activeToday
      ? `${streak.count}-day run`
      : `${streak.count}-day run, waiting for today`;
  return {
    level: projected.level,
    mood: MOOD_LABEL[projected.mood],
    day: life ? `Day ${life.dayCount}` : null,
    stage: life?.stage.label ?? null,
    run,
    cares: `${cares} ${cares === 1 ? "care" : "cares"}`,
    best: bestStreak > 0 ? `${bestStreak}-day best run` : null,
  };
}
