import { describe, expect, it } from "vitest";
import { seasonFor } from "./season";

const at = (month: number) => new Date(2026, month, 15, 12);

describe("the room's season", () => {
  it("is winter from December through February", () => {
    expect([11, 0, 1].map((month) => seasonFor(at(month)))).toEqual(["winter", "winter", "winter"]);
  });

  it("is autumn from September through November", () => {
    expect([8, 9, 10].map((month) => seasonFor(at(month)))).toEqual(["autumn", "autumn", "autumn"]);
  });

  it("is nothing from March through August", () => {
    expect([2, 3, 4, 5, 6, 7].map((month) => seasonFor(at(month)))).toEqual([null, null, null, null, null, null]);
  });
});
