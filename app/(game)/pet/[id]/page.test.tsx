import { render, screen } from "@testing-library/react";
import { beforeEach, expect, it, vi } from "vitest";
import { getPublicEnv } from "@/config/env";
import { CareActionType, PetPersonality, PetSpecies } from "@/lib/game/enums";
import type { PetOnChain } from "@/lib/solana/accounts";
import PetPage from "./page";

const reads = vi.hoisted(() => ({ pet: vi.fn(), guestbook: vi.fn() }));

const PET_ADDRESS = "4tRrTMvVN2qFyEnUcCTTCUUUTvK4rctgbLdhLdEMSMvf";

vi.mock("@/server/solana", () => ({
  readPet: reads.pet,
  readGuildAt: async () => null,
  readGuestbook: reads.guestbook,
  readGatheringsCame: async () => 0,
}));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/server/keepsake", async () => ({ readKeepsake: async () => null }));
vi.mock("@/server/sponsor", async () => ({ sponsorState: async () => ({ available: false }) }));

const pet = (name: string, birthTimestampSeconds: number): PetOnChain =>
  ({
    pet: {
      address: PET_ADDRESS,
      owner: "owner",
      name,
      species: PetSpecies.LunaCat,
      personality: PetPersonality.Curious,
      birthTimestamp: birthTimestampSeconds,
      level: 4,
      xp: 320,
      stats: { hunger: 40, happiness: 60, energy: 70, hygiene: 80 },
      statsUpdatedAt: Date.now(),
      lastCareAt: [0, 0, 0, 0],
      wearing: 0,
    },
    passport: {
      address: "passport",
      pet: PET_ADDRESS,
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
  }) as unknown as PetOnChain;

beforeEach(() => {
  reads.pet.mockReset();
  reads.guestbook.mockReset();
  reads.guestbook.mockResolvedValue(null);
});

it("renders the pet's Passport with its live badge snippet", async () => {
  // Adopted 55 days ago: adoption day is day one, so the record reads Day 56.
  reads.pet.mockResolvedValue(pet("Puff", Math.floor(Date.now() / 1000) - 55 * 86_400));
  render(await PetPage({ params: Promise.resolve({ id: PET_ADDRESS }) }));
  expect(screen.getByRole("heading", { level: 1, name: "Puff" })).toBeVisible();
  expect(screen.getByText(/Day 56 together/)).toBeVisible();
  expect(screen.getAllByText("Homegrown").length).toBeGreaterThan(0);
  expect(screen.getByRole("heading", { name: "The story so far" })).toBeVisible();
  // The badge snippet lives in the "On the record" fold: open it, as a player would.
  // (A sticker is also called "On the record"; the fold is the one inside a details.)
  const fold = screen
    .getAllByText("On the record")
    .map((element) => element.closest("details"))
    .find((element): element is HTMLDetailsElement => element !== null);
  if (fold) fold.open = true;
  expect(
    screen.getByText(`![Puff on Pawket](${getPublicEnv().appUrl}/api/pet/${PET_ADDRESS}/badge)`),
  ).toBeVisible();
  expect(screen.getByText(/A live badge, for a page of yours/)).toBeVisible();
});

it("reads a pet's tell and favourite thing from its recorded cares", async () => {
  const withCares = pet("Pepper", Math.floor(Date.now() / 1000) - 55 * 86_400);
  withCares.passport.recent = [
    { action: CareActionType.Play, at: 1 },
    { action: CareActionType.Play, at: 2 },
    { action: CareActionType.Play, at: 3 },
  ];
  reads.pet.mockResolvedValue(withCares);
  render(await PetPage({ params: Promise.resolve({ id: PET_ADDRESS }) }));
  expect(screen.getByText(/already at the door with the red ball/)).toBeVisible();
  expect(screen.getByText("Lately: the red ball")).toBeVisible();
});

it("says plainly when Solana did not answer, without a badge", async () => {
  reads.pet.mockRejectedValueOnce(new Error("offline"));
  render(await PetPage({ params: Promise.resolve({ id: PET_ADDRESS }) }));
  expect(screen.getByText("This page could not read the pet just now. Trying again only reads its record.")).toBeVisible();
  expect(screen.queryByText(/live badge, for a page of yours/i)).toBeNull();
});
