import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { GuildToday, type TodayPet } from "./today";

const pet = (name: string): TodayPet => ({
  address: `pet-${name}`,
  name,
  look: { form: "cat", temper: "curious", feeling: "happy", wearing: null, seed: name },
  level: 4,
});

it("shows who played today as presence, with a way to join in", () => {
  render(<GuildToday guildName="Sunbeam Club" played={[pet("Miso"), pet("Pepper")]} />);
  expect(screen.getByRole("heading", { name: "Today at Sunbeam Club" })).toBeVisible();
  expect(screen.getByText("Miso")).toBeVisible();
  expect(screen.getByText("Pepper")).toBeVisible();
  expect(screen.getByText("2 played")).toBeVisible();
  expect(screen.getByRole("link", { name: "Play today's round" })).toHaveAttribute("href", "/playground");
});

it("leaves the first round to whoever takes it", () => {
  render(<GuildToday guildName="Sunbeam Club" played={[]} />);
  expect(screen.getByText("No one has played today's round yet. The first one starts it.")).toBeVisible();
  expect(screen.getByText("0 played")).toBeVisible();
});
