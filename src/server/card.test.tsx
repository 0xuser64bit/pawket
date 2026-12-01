// @vitest-environment node
import { afterEach, expect, it, vi } from "vitest";
import sharp from "sharp";
import type { Feeling, PetForm, Temper } from "@/components/pk/pet-art";
import { WEARABLES } from "@/lib/closet/catalog";
import { CareActionType, PetPersonality, PetSpecies } from "@/lib/game/enums";
import type { PetOnChain } from "@/lib/solana/accounts";
import { petBadge, petCard, petSvg, storyCard } from "./card";

afterEach(() => vi.unstubAllGlobals());

it.each(["wide", "square"] as const)("renders a %s share card without a font-service dependency", async (shape) => {
  const localFetch = globalThis.fetch;
  const network: string[] = [];
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.startsWith("data:")) return localFetch(input, init);
    network.push(url);
    return Promise.resolve(new Response("Temporary HTTP 503", { status: 503 }));
  });
  const image = await petCard(null, shape);
  const bytes = Buffer.from(await image.arrayBuffer());
  expect(await sharp(bytes).metadata()).toMatchObject(shape === "wide"
    ? { format: "png", width: 1200, height: 630 }
    : { format: "png", width: 800, height: 800 });
  expect(network).toEqual([]);
});

const FORMS: PetForm[] = ["cat", "dog", "bun"];
const TEMPERS: Temper[] = ["curious", "cozy", "brave", "mischief"];
const FEELINGS: Feeling[] = ["radiant", "happy", "okay", "hungry", "lonely", "tired", "scruffy"];

it("draws every pet as plain SVG without React rendering it, so PetArt stays free of hooks", () => {
  for (const form of FORMS)
    for (const temper of TEMPERS)
      for (const feeling of FEELINGS)
        for (const wearing of [null, ...WEARABLES.map((item) => item.id)]) {
          const svg = petSvg({ form, temper, feeling, wearing });
          expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" '), `${form} ${feeling} ${wearing}`).toBe(true);
          expect(svg, `${form} ${feeling} ${wearing}`).not.toMatch(/\[object |undefined|NaN/);
        }
});

const BADGE_PET = {
  pet: {
    address: "4tRrTMvVN2qFyEnUcCTTCUUUTvK4rctgbLdhLdEMSMvf",
    owner: "owner",
    name: "Miso",
    species: PetSpecies.LunaCat,
    personality: PetPersonality.Cozy,
    birthTimestamp: Math.floor((Date.parse("2026-12-01T12:00:00.000Z") - 55 * 86_400_000) / 1000),
    level: 1,
    xp: 0,
    stats: { hunger: 70, happiness: 70, energy: 70, hygiene: 70 },
    statsUpdatedAt: Math.floor(Date.parse("2026-12-01T12:00:00.000Z") / 1000),
    lastCareAt: { [CareActionType.Feed]: 0, [CareActionType.Play]: 0, [CareActionType.Groom]: 0, [CareActionType.Rest]: 0 },
    wearing: 0,
  },
  passport: {
    address: "passport",
    pet: "4tRrTMvVN2qFyEnUcCTTCUUUTvK4rctgbLdhLdEMSMvf",
    owner: "owner",
    eventCount: 33,
    careCount: 32,
    plays: 4,
    streak: 3,
    bestStreak: 7,
    lastActiveDay: Math.floor(Date.parse("2026-12-01T12:00:00.000Z") / 86_400_000),
    lastPlayDay: 0,
    recent: [],
  },
  member: null,
} as unknown as PetOnChain;

it("draws the live badge at its own size without a font-service dependency", async () => {
  const localFetch = globalThis.fetch;
  const network: string[] = [];
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.startsWith("data:")) return localFetch(input, init);
    network.push(url);
    return Promise.resolve(new Response("Temporary HTTP 503", { status: 503 }));
  });
  const image = await petBadge(BADGE_PET, new Date("2026-12-01T12:00:00.000Z"));
  const bytes = Buffer.from(await image.arrayBuffer());
  expect(await sharp(bytes).metadata()).toMatchObject({ format: "png", width: 800, height: 420 });
  expect(network).toEqual([]);
});

it("draws the story card at its own size without a font-service dependency", async () => {
  const localFetch = globalThis.fetch;
  const network: string[] = [];
  vi.stubGlobal("fetch", (input: RequestInfo | URL, init?: RequestInit) => {
    const url = input instanceof Request ? input.url : String(input);
    if (url.startsWith("data:")) return localFetch(input, init);
    network.push(url);
    return Promise.resolve(new Response("Temporary HTTP 503", { status: 503 }));
  });
  const image = await storyCard(BADGE_PET, { waves: 5, guildName: "Sunbeam Club", guildSince: "2026-10-20T09:00:00.000Z" }, new Date("2026-12-01T12:00:00.000Z"));
  const bytes = Buffer.from(await image.arrayBuffer());
  expect(await sharp(bytes).metadata()).toMatchObject({ format: "png", width: 1200, height: 630 });
  expect(network).toEqual([]);
});
