import { GATHERING_LIMITS } from "@/lib/solana/program";
import { localMinute } from "@/lib/utils/local-datetime";

export interface Ritual {
  id: string;
  name: string;
  title: string;
  note: string;
  /** The same duration choices the plan sheet offers. */
  hours: "1" | "2" | "3" | "6" | "24";
  /** Local weekday (0 Sunday) and hour for the next one. */
  weekday: number;
  hour: number;
  when: string;
}

export const RITUALS: readonly Ritual[] = [
  {
    id: "feeding-circle",
    name: "Feeding Circle Friday",
    title: "Feeding Circle Friday",
    note: "Bring a bowl and a story. One hour together, wherever you are.",
    hours: "1",
    weekday: 5,
    hour: 18,
    when: "Fridays · 18:00",
  },
  {
    id: "hop-together",
    name: "Hop-together day",
    title: "Hop-together day",
    note: "Play today's Hop, then tell the guild how it went.",
    hours: "2",
    weekday: 6,
    hour: 11,
    when: "Saturdays · 11:00",
  },
  {
    id: "window-watch",
    name: "Window watch",
    title: "Window watch",
    note: "A quiet hour by the window. Bring a blanket.",
    hours: "1",
    weekday: 0,
    hour: 17,
    when: "Sundays · 17:00",
  },
];

/** Every ritual must fit the program's event limits before it can be offered. */
export function ritualFits(ritual: Ritual): boolean {
  return (
    ritual.title.length >= GATHERING_LIMITS.minTitle &&
    ritual.title.length <= GATHERING_LIMITS.maxTitle &&
    ritual.note.length <= GATHERING_LIMITS.maxNote &&
    ["1", "2", "3", "6", "24"].includes(ritual.hours)
  );
}

/**
 * The next local occurrence of a weekday and hour, as the plan sheet's
 * `YYYY-MM-DDTHH:mm` value. A time that has already passed today moves a week.
 */
export function nextRitualStart(now: Date, weekday: number, hour: number): string {
  const at = new Date(now);
  at.setHours(hour, 0, 0, 0);
  let days = (weekday - at.getDay() + 7) % 7;
  if (days === 0 && at.getTime() <= now.getTime()) days = 7;
  at.setDate(at.getDate() + days);
  return localMinute(at);
}
