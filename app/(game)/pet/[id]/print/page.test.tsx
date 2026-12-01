import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { PetPersonality, PetSpecies } from "@/lib/game/enums";
import type { PetOnChain } from "@/lib/solana/accounts";
import PrintPetPage from "./page";

const reads = vi.hoisted(() => ({ pet: vi.fn() }));
vi.mock("@/server/solana", () => ({ readPet: reads.pet }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));

const PET = "4tRrTMvVN2qFyEnUcCTTCUUUTvK4rctgbLdhLdEMSMvf";
const pet = {
  pet: {
    address: PET,
    owner: "owner",
    name: "Puff",
    species: PetSpecies.LunaCat,
    personality: PetPersonality.Curious,
    birthTimestamp: Math.floor(Date.parse("2026-10-06T12:00:00.000Z") / 1000),
    level: 4,
    xp: 320,
    stats: { hunger: 40, happiness: 60, energy: 70, hygiene: 80 },
    statsUpdatedAt: Date.parse("2026-12-01T12:00:00.000Z") / 1000,
    lastCareAt: { feed: 0, play: 0, groom: 0, rest: 0 },
    wearing: 0,
  },
  passport: {
    address: "passport",
    pet: PET,
    owner: "owner",
    eventCount: 33,
    careCount: 32,
    plays: 0,
    streak: 0,
    bestStreak: 2,
    lastActiveDay: 0,
    lastPlayDay: 0,
    recent: [],
  },
  member: null,
} as unknown as PetOnChain;

beforeEach(() => reads.pet.mockReset());

it("offers the drawn card and the live link for printing", async () => {
  reads.pet.mockResolvedValue(pet);
  render(await PrintPetPage({ params: Promise.resolve({ id: PET }) }));
  expect(screen.getByRole("img", { name: "Puff, the story so far" })).toHaveAttribute("src", `/api/pet/${PET}/story`);
  expect(screen.getByText("Puff")).toBeVisible();
  expect(screen.getByText(/Kept on Solana since 6 Oct 2026/)).toBeVisible();
  expect(screen.getByRole("button", { name: "Print or save PDF" })).toBeVisible();
  expect(screen.getByText(/Save as PDF/)).toBeVisible();
});

it("says plainly when the pet cannot be read", async () => {
  reads.pet.mockRejectedValueOnce(new Error("offline"));
  render(await PrintPetPage({ params: Promise.resolve({ id: PET }) }));
  expect(screen.getByText("This page could not read the pet just now. Trying again only reads its record.")).toBeVisible();
});
