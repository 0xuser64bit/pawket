const DAY_MS = 86_400_000;

/**
 * Three neighbours for the UTC day, chosen deterministically from the whole
 * park. The order is by address so the window does not depend on how the
 * page happened to read the pets, and it turns over with the day.
 */
export function neighboursForDay<T extends { address: string }>(
  pets: readonly T[],
  now: Date = new Date(),
  count = 3,
): T[] {
  if (pets.length === 0 || count <= 0) return [];
  const sorted = [...pets].sort((a, b) => a.address.localeCompare(b.address));
  const day = Math.floor(now.getTime() / DAY_MS);
  const start = ((day % sorted.length) + sorted.length) % sorted.length;
  return Array.from({ length: Math.min(count, sorted.length) }, (_, index) => sorted[(start + index) % sorted.length]);
}
