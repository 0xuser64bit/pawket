import { fireEvent, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import { occasionFor } from "@/lib/game/occasion";
import { OccasionCard } from "./occasion";

const DAY = 86_400_000;
const adopted = new Date("2026-01-01T12:00:00.000Z");
const occasion = occasionFor(adopted.toISOString(), new Date(adopted.getTime() + 365 * DAY))!;

it("marks the occasion and offers the heart", () => {
  const heart = vi.fn();
  render(<OccasionCard occasion={occasion} onHeart={heart} />);
  expect(screen.getByRole("heading", { name: "A year together" })).toBeVisible();
  expect(screen.getByText("A year of small rituals, kept.")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Make a heart" }));
  expect(heart).toHaveBeenCalledOnce();
});
