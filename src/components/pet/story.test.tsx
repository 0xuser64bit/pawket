import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { storyFor } from "@/lib/pet/story";
import { StoryCard } from "./story";

const story = storyFor(
  {
    name: "Miso",
    createdAt: "2026-10-06T12:00:00.000Z",
    careCount: 32,
    plays: 4,
    bestStreak: 7,
    waves: 5,
    guildName: "Sunbeam Club",
    guildSince: "2026-10-20T09:00:00.000Z",
  },
  new Date("2026-12-01T12:00:00.000Z"),
);

it("tells the Passport's story with its real totals", () => {
  render(<StoryCard story={story} />);
  expect(screen.getByRole("heading", { name: "The story so far" })).toBeVisible();
  expect(screen.getByText(/Miso came home on 6 Oct 2026/)).toBeVisible();
  expect(screen.getByText("32 cares")).toBeVisible();
  expect(screen.getByText("7 days in a row")).toBeVisible();
  expect(screen.getByText("4 rounds")).toBeVisible();
  expect(screen.getByText("5 waves")).toBeVisible();
  expect(screen.getByText("Sunbeam Club")).toBeVisible();
  expect(screen.getByText(/Read from the Passport/)).toBeVisible();
});
