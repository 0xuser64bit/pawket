import { render, screen } from "@testing-library/react";
import { expect, it } from "vitest";
import { CareActionType, PetPersonality } from "@/lib/game/enums";
import { PetTell } from "./pet-tell";

const care = (action: CareActionType, count: number) =>
  Array.from({ length: count }, () => ({ action }));

it("says nothing while a pet is still new", () => {
  const { container } = render(
    <PetTell name="Pepper" personality={PetPersonality.Curious} careLog={care(CareActionType.Play, 2)} />,
  );
  expect(container).toBeEmptyDOMElement();
});

it("says what a pet has been choosing, in its own temperament", () => {
  render(
    <PetTell name="Pepper" personality={PetPersonality.Brave} careLog={care(CareActionType.Play, 3)} />,
  );
  expect(screen.getByText("Pepper brings the ball back even when it was not thrown.")).toBeVisible();
});
