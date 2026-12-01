// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";
import { GET } from "./route";

const mocks = vi.hoisted(() => ({
  readPet: vi.fn(),
  readGuestbook: vi.fn(),
  readGuildAt: vi.fn(),
  story: vi.fn(async () => new Response("png", { headers: { "content-type": "image/png" } })),
}));
vi.mock("@/server/solana", () => ({ readPet: mocks.readPet, readGuestbook: mocks.readGuestbook, readGuildAt: mocks.readGuildAt }));
vi.mock("@/server/card", () => ({ storyCard: mocks.story }));

const PET = "4tRrTMvVN2qFyEnUcCTTCUUUTvK4rctgbLdhLdEMSMvf";
const request = (path = `/api/pet/${PET}/story`) => new Request(`http://localhost${path}`);
const params = (pet = PET) => ({ params: Promise.resolve({ pet }) });

beforeEach(() => {
  mocks.readPet.mockReset();
  mocks.readGuestbook.mockReset().mockResolvedValue(null);
  mocks.readGuildAt.mockReset().mockResolvedValue(null);
  mocks.story.mockClear();
});

it("refuses an address it cannot read before asking Solana", async () => {
  const response = await GET(request("/api/pet/no/story"), params("no"));
  expect(response.status).toBe(404);
  expect(mocks.readPet).not.toHaveBeenCalled();
});

it("says plainly when Solana did not answer, with no card", async () => {
  mocks.readPet.mockRejectedValueOnce(new Error("offline"));
  const response = await GET(request(), params());
  expect(response.status).toBe(503);
  expect(mocks.story).not.toHaveBeenCalled();
});

it("draws the story with the guestbook and guild it read", async () => {
  mocks.readPet.mockResolvedValueOnce({
    pet: { address: PET, birthTimestamp: 0 },
    passport: { careCount: 0, plays: 0, bestStreak: 0 },
    member: { guild: "guild", joinedAt: 1_700_000_000 },
  });
  mocks.readGuestbook.mockResolvedValueOnce({ waves: 5 });
  mocks.readGuildAt.mockResolvedValueOnce({ name: "Sunbeam Club" });
  const response = await GET(request(), params());
  expect(response.status).toBe(200);
  expect(mocks.story).toHaveBeenCalledWith(
    expect.objectContaining({ pet: expect.objectContaining({ address: PET }) }),
    expect.objectContaining({ waves: 5, guildName: "Sunbeam Club" }),
  );
  expect(response.headers.get("Cache-Control")).toBe("public, max-age=60, s-maxage=300");
});
