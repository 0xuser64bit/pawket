const DAY_MS = 86_400_000;

export interface LifeStage {
  id: string;
  label: string;
  says: string;
  /** Whole days since adoption at which this stage begins. */
  fromDay: number;
}

export const LIFE_STAGES: readonly LifeStage[] = [
  { id: "brand-new", label: "Brand new", says: "Everything is still a first.", fromDay: 0 },
  { id: "settling-in", label: "Settling in", says: "A week of you. The room is becoming theirs.", fromDay: 7 },
  { id: "homegrown", label: "Homegrown", says: "A month of small rituals, kept.", fromDay: 30 },
  { id: "rooted", label: "Rooted", says: "A hundred days of showing up.", fromDay: 100 },
  { id: "old-friend", label: "Old friend", says: "A year together, and counting.", fromDay: 365 },
];

export interface LifeStageView {
  /** Whole days since adoption. 0 on the day they came home. */
  days: number;
  /** The day count a player sees: day 1 is adoption day. */
  dayCount: number;
  stage: LifeStage;
  next: LifeStage | null;
  /** Days until the next stage, when there is one. */
  daysToNext: number | null;
}

function stageIndex(days: number): number {
  let index = 0;
  for (let i = 0; i < LIFE_STAGES.length; i++) {
    if (days >= LIFE_STAGES[i].fromDay) index = i;
  }
  return index;
}

/**
 * Whole days since adoption, 0 on the day they came home. A clock that runs
 * behind the adoption date counts as day 0; a date that cannot be read
 * returns null.
 */
export function daysSinceAdoption(createdAt: string, now: Date): number | null {
  const at = Date.parse(createdAt);
  if (!Number.isFinite(at)) return null;
  return Math.max(0, Math.floor((now.getTime() - at) / DAY_MS));
}

/**
 * Derives a pet's life stage and day count from its adoption date. The same
 * derivation runs for a local pet's `createdAt` and a chain pet's birth
 * timestamp mapped into `createdAt`; nothing is stored, and nothing here can
 * reach a vital, XP or a score.
 */
export function lifeStageView(createdAt: string, now: Date = new Date()): LifeStageView | null {
  const days = daysSinceAdoption(createdAt, now);
  if (days === null) return null;
  const index = stageIndex(days);
  const next = index + 1 < LIFE_STAGES.length ? LIFE_STAGES[index + 1] : null;
  return {
    days,
    dayCount: days + 1,
    stage: LIFE_STAGES[index],
    next,
    daysToNext: next === null ? null : next.fromDay - days,
  };
}
