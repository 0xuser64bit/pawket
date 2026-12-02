import { describe, expect, it } from "vitest";
import { neighboursForDay } from "./neighbours";

const pets = ["c", "a", "d", "b"].map((address) => ({ address, name: address.toUpperCase() }));
const day = new Date("2026-12-01T10:00:00.000Z");

describe("the park's neighbours", () => {
  it("picks the same window for the same UTC day, whatever order the park was read in", () => {
    const first = neighboursForDay(pets, day);
    const second = neighboursForDay([...pets].reverse(), day);
    expect(first.map((pet) => pet.address)).toEqual(second.map((pet) => pet.address));
    expect(first).toHaveLength(3);
  });

  it("turns the window over with the UTC day", () => {
    const today = neighboursForDay(pets, day).map((pet) => pet.address);
    const tomorrow = neighboursForDay(pets, new Date(day.getTime() + 86_400_000)).map((pet) => pet.address);
    expect(tomorrow).not.toEqual(today);
  });

  it("never repeats a pet inside one window, even when the park is smaller than the window", () => {
    const one = neighboursForDay(pets.slice(0, 1), day, 3);
    expect(one).toHaveLength(1);
    expect(new Set(one.map((pet) => pet.address)).size).toBe(1);
  });

  it("returns nothing for an empty park", () => {
    expect(neighboursForDay([], day)).toEqual([]);
  });
});
