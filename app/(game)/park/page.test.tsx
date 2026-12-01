import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { CareActionType, PetPersonality, PetSpecies } from "@/lib/game/enums";
import type { PetOnChain } from "@/lib/solana/accounts";

const reads = vi.hoisted(() => ({ pets: vi.fn(), guilds: vi.fn() }));
vi.mock("@/server/solana", () => ({ readAllPets: reads.pets, readGuilds: reads.guilds }));
vi.mock("@/lib/analytics/events", () => ({ recordParkOpened: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
vi.mock("@/lib/solana/browser-client", () => ({ useConnected: () => null, rpc: {} }));
vi.mock("@/lib/solana/use-send", () => ({
  usePawketSend: () => ({ busy: false, act: vi.fn() }),
  useSponsor: () => ({ data: { available: true } }),
  rentWaits: () => false,
}));
import ParkPage from "./page";

const ADDRESSES = [
  "4tRrTMvVN2qFyEnUcCTTCUUUTvK4rctgbLdhLdEMSMvf",
  "G1rX7waSkiFWy4MpKBupo2iLqXMjmiDSHEaty4TtCMy",
];

function pet(name: string, address: string): PetOnChain {
  return {
    pet: {
      address,
      owner: `owner-${name}`,
      name,
      species: PetSpecies.LunaCat,
      personality: PetPersonality.Curious,
      birthTimestamp: 0,
      level: 1,
      xp: 0,
      stats: { hunger: 80, happiness: 80, energy: 80, hygiene: 80 },
      statsUpdatedAt: Date.now(),
      lastCareAt: { [CareActionType.Feed]: 0, [CareActionType.Play]: 0, [CareActionType.Groom]: 0, [CareActionType.Rest]: 0 },
      wearing: 0,
    },
    passport: {
      address: `passport-${name}`,
      pet: address,
      owner: `owner-${name}`,
      eventCount: 1,
      careCount: 0,
      plays: 0,
      streak: 0,
      bestStreak: 0,
      lastActiveDay: 0,
      lastPlayDay: 0,
      recent: [],
    },
    member: null,
  } as unknown as PetOnChain;
}

afterEach(() => vi.resetAllMocks());

it("offers a daily window of neighbours with the wave in reach", async () => {
  reads.pets.mockResolvedValue([pet("Miso", ADDRESSES[0]), pet("Pepper", ADDRESSES[1])]);
  reads.guilds.mockResolvedValue([]);
  render(await ParkPage({ searchParams: Promise.resolve({}) }));
  expect(screen.getByText("Neighbours to notice")).toBeVisible();
  expect(screen.getAllByText("Miso").length).toBeGreaterThan(0);
  expect(screen.getAllByRole("button", { name: "Wave" })).toHaveLength(2);
});

it("starts the independent guild scan before the pet scan finishes", async () => {
  let finishPets!: (pets: []) => void;
  reads.pets.mockReturnValue(new Promise<[]>((resolve) => { finishPets = resolve; }));
  reads.guilds.mockResolvedValue([]);
  const pending = ParkPage({ searchParams: Promise.resolve({}) });
  try {
    await waitFor(() => expect(reads.guilds).toHaveBeenCalledOnce());
  } finally {
    finishPets([]);
  }
  render(await pending);
  expect(screen.getByRole("heading", { name: "Park", level: 1 })).toBeVisible();
  expect(screen.getByText("Nobody is out yet")).toBeVisible();
});

it("keeps pet discovery available when the optional guild read fails", async () => {
  reads.pets.mockResolvedValue([]);
  reads.guilds.mockRejectedValue(new Error("Guild RPC unavailable"));
  render(await ParkPage({ searchParams: Promise.resolve({}) }));
  expect(screen.getByText("Nobody is out yet")).toBeVisible();
});
