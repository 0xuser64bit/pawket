import { describe, expect, it } from "vitest";
import { lifeStageView, LIFE_STAGES } from "./lifestage";

const DAY_MS = 86_400_000;
const adopted = new Date("2026-01-01T12:00:00.000Z");

function atDay(days: number): Date {
  return new Date(adopted.getTime() + days * DAY_MS);
}

describe("lifeStageView", () => {
  it("counts adoption day as day one", () => {
    expect(lifeStageView(adopted.toISOString(), adopted)).toMatchObject({ days: 0, dayCount: 1 });
  });

  it("grows by one each whole day", () => {
    expect(lifeStageView(adopted.toISOString(), atDay(0))).toMatchObject({ dayCount: 1 });
    expect(lifeStageView(adopted.toISOString(), atDay(1))).toMatchObject({ dayCount: 2 });
    expect(lifeStageView(adopted.toISOString(), atDay(41))).toMatchObject({ dayCount: 42 });
  });

  it("keeps a stage across its whole range", () => {
    expect(lifeStageView(adopted.toISOString(), atDay(6))?.stage.id).toBe("brand-new");
    expect(lifeStageView(adopted.toISOString(), atDay(7))?.stage.id).toBe("settling-in");
    expect(lifeStageView(adopted.toISOString(), atDay(29))?.stage.id).toBe("settling-in");
    expect(lifeStageView(adopted.toISOString(), atDay(30))?.stage.id).toBe("homegrown");
    expect(lifeStageView(adopted.toISOString(), atDay(99))?.stage.id).toBe("homegrown");
    expect(lifeStageView(adopted.toISOString(), atDay(100))?.stage.id).toBe("rooted");
    expect(lifeStageView(adopted.toISOString(), atDay(364))?.stage.id).toBe("rooted");
    expect(lifeStageView(adopted.toISOString(), atDay(365))?.stage.id).toBe("old-friend");
  });

  it("never regresses: stages are ordered by their fromDay", () => {
    const fromDays = LIFE_STAGES.map((stage) => stage.fromDay);
    expect(fromDays).toEqual([...fromDays].sort((a, b) => a - b));
    expect(fromDays[0]).toBe(0);
  });

  it("knows the next stage, until there is none", () => {
    const settling = lifeStageView(adopted.toISOString(), atDay(10));
    expect(settling?.next?.id).toBe("homegrown");
    expect(settling?.daysToNext).toBe(20);
    const last = lifeStageView(adopted.toISOString(), atDay(400));
    expect(last?.next).toBeNull();
    expect(last?.daysToNext).toBeNull();
  });

  it("clamps a clock that runs behind the adoption date", () => {
    expect(lifeStageView(adopted.toISOString(), new Date(adopted.getTime() - 3 * DAY_MS))).toMatchObject({
      days: 0,
      dayCount: 1,
      stage: { id: "brand-new" },
    });
  });

  it("returns nothing for a date it cannot read", () => {
    expect(lifeStageView("not a date")).toBeNull();
    expect(lifeStageView("", atDay(5))).toBeNull();
  });
});
