import { daysSinceAdoption } from "./lifestage";

/**
 * The days that come around. Derived only from the adoption date, in the same
 * way as the life stage: nothing is stored, and nothing here can reach a
 * vital, XP, a cooldown or a score.
 */

export type OccasionKind = "year" | "hundred" | "month";

export interface Occasion {
  kind: OccasionKind;
  /** Years for a year, hundreds for a hundreds day, 1 for a month. */
  count: number;
  label: string;
  line: string;
}

function yearOccasion(years: number): Occasion {
  return {
    kind: "year",
    count: years,
    label: years === 1 ? "A year together" : `${years} years together`,
    line: years === 1 ? "A year of small rituals, kept." : `${years} years of showing up.`,
  };
}

function hundredOccasion(hundreds: number): Occasion {
  return {
    kind: "hundred",
    count: hundreds,
    label: hundreds === 1 ? "A hundred days" : `${hundreds * 100} days together`,
    line: hundreds === 1 ? "A hundred days of showing up." : `${hundreds * 100} days of showing up.`,
  };
}

/**
 * The occasion today, if this is one. A year takes precedence over a hundreds
 * day, and both over the first month. Adoption day itself is not an occasion.
 */
export function occasionFor(createdAt: string, now: Date = new Date()): Occasion | null {
  const days = daysSinceAdoption(createdAt, now);
  if (days === null || days <= 0) return null;
  if (days % 365 === 0) return yearOccasion(days / 365);
  if (days % 100 === 0) return hundredOccasion(days / 100);
  if (days === 30) {
    return {
      kind: "month",
      count: 1,
      label: "One month home",
      line: "A month of small rituals, kept.",
    };
  }
  return null;
}
