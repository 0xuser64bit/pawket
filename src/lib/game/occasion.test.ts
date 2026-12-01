import { describe, expect, it } from "vitest";
import { occasionFor } from "./occasion";

const DAY = 86_400_000;
const adopted = new Date("2026-01-01T12:00:00.000Z");
const at = (days: number) => new Date(adopted.getTime() + days * DAY);

describe("the days that come around", () => {
  it("does not make adoption day itself an occasion", () => {
    expect(occasionFor(adopted.toISOString(), adopted)).toBeNull();
  });

  it("marks the first month, and only that day", () => {
    expect(occasionFor(adopted.toISOString(), at(29))).toBeNull();
    expect(occasionFor(adopted.toISOString(), at(30))).toMatchObject({ kind: "month", label: "One month home" });
    expect(occasionFor(adopted.toISOString(), at(31))).toBeNull();
  });

  it("marks each hundred days", () => {
    expect(occasionFor(adopted.toISOString(), at(99))).toBeNull();
    expect(occasionFor(adopted.toISOString(), at(100))).toMatchObject({ kind: "hundred", label: "A hundred days" });
    expect(occasionFor(adopted.toISOString(), at(200))).toMatchObject({ kind: "hundred", label: "200 days together" });
    expect(occasionFor(adopted.toISOString(), at(201))).toBeNull();
  });

  it("marks each year, and lets the year win over a hundreds day", () => {
    expect(occasionFor(adopted.toISOString(), at(364))).toBeNull();
    expect(occasionFor(adopted.toISOString(), at(365))).toMatchObject({ kind: "year", label: "A year together" });
    expect(occasionFor(adopted.toISOString(), at(730))).toMatchObject({ kind: "year", label: "2 years together" });
  });

  it("says nothing for a date it cannot read", () => {
    expect(occasionFor("not a date", at(30))).toBeNull();
    expect(occasionFor("", at(30))).toBeNull();
  });

  it("does not go back before the adoption date", () => {
    expect(occasionFor(adopted.toISOString(), new Date(adopted.getTime() - 30 * DAY))).toBeNull();
  });
});
