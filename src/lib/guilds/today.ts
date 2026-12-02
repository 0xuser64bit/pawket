import { utcDay } from "@/lib/guest/pet";

/**
 * Presence in a guild's daily round. A round is a recorded action on the
 * pet's own Passport, never a score and never a rank.
 */
export function playedToday(record: { lastDailyPlayDay: string | null }, now: Date = new Date()): boolean {
  return record.lastDailyPlayDay !== null && record.lastDailyPlayDay === utcDay(now);
}
