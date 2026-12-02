export type Season = "autumn" | "winter";

/** September–November: leaves may drift past the window. */
export const AUTUMN: ReadonlySet<number> = new Set([8, 9, 10]);
/** December–February: snow may drift past the window. */
export const WINTER: ReadonlySet<number> = new Set([11, 0, 1]);

/**
 * The room's season, in the device's local months, exactly where the room set
 * and the flat leaves already read it. `null` is the rest of the year.
 */
export function seasonFor(now: Date = new Date()): Season | null {
  const month = now.getMonth();
  if (WINTER.has(month)) return "winter";
  if (AUTUMN.has(month)) return "autumn";
  return null;
}
