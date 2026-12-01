import { describe, expect, it } from "vitest";
import { storyFor } from "./story";

const NOW = new Date("2026-12-01T12:00:00.000Z");
const input = {
  name: "Miso",
  createdAt: "2026-10-06T12:00:00.000Z",
  careCount: 32,
  plays: 4,
  bestStreak: 7,
  waves: 5,
  guildName: "Sunbeam Club",
  guildSince: "2026-10-20T09:00:00.000Z",
};

describe("a pet's story so far", () => {
  it("opens with the arrival and the day count", () => {
    expect(storyFor(input, NOW).lead).toBe("Miso came home on 6 Oct 2026. Today is day 57 together.");
  });

  it("tells only the totals the record actually holds", () => {
    const story = storyFor(input, NOW);
    expect(story.chapters.map((chapter) => chapter.id)).toEqual(["keeping", "run", "rounds", "neighbours", "guild", "today"]);
    expect(story.chapters[0]).toMatchObject({ title: "32 cares", line: "32 cares, each a transaction signed for Miso." });
    expect(story.chapters[4]).toMatchObject({ title: "Sunbeam Club", line: "Miso joined Sunbeam Club on 20 Oct 2026." });
  });

  it("leaves out a chapter that never happened", () => {
    const story = storyFor({ ...input, plays: 0, waves: 0, bestStreak: 0, guildName: null, guildSince: null }, NOW);
    expect(story.chapters.map((chapter) => chapter.id)).toEqual(["keeping", "today"]);
  });

  it("does not call a new pet's empty record a history", () => {
    const story = storyFor({ ...input, careCount: 0, plays: 0, waves: 0, bestStreak: 0, guildName: null, guildSince: null }, NOW);
    expect(story.chapters[0].line).toBe("No care has been written yet. The first one starts the record.");
  });

  it("keeps one wave and one round in the singular", () => {
    const story = storyFor({ ...input, plays: 1, waves: 1 }, NOW);
    expect(story.chapters.find((chapter) => chapter.id === "rounds")?.title).toBe("1 round");
    expect(story.chapters.find((chapter) => chapter.id === "neighbours")?.title).toBe("1 wave");
  });

  it("still says who came home when the date cannot be read", () => {
    expect(storyFor({ ...input, createdAt: "not a date" }, NOW).lead).toBe("Miso's record starts here.");
  });
});
