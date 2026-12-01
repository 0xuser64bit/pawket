import { expect, it, vi } from "vitest";
import type { Address } from "@solana/kit";
import { waveAt } from "./wave";

const mocks = vi.hoisted(() => ({
  act: vi.fn().mockResolvedValue({ outcome: "confirmed" }),
  guestbook: vi.fn(async () => ({ address: "Guestbook111111111111111111111111111111" })),
  instruction: vi.fn(() => ({ programAddress: "Program" })),
}));
vi.mock("@/lib/solana/pda", () => ({ deriveGuestbookPda: mocks.guestbook }));
vi.mock("@/lib/solana/instructions", () => ({ getWaveInstruction: mocks.instruction }));

it("composes the one wave with the shared label and instruction", async () => {
  const sender = { act: mocks.act } as unknown as Parameters<typeof waveAt>[0];
  const pet = "4tRrTMvVN2qFyEnUcCTTCUUUTvK4rctgbLdhLdEMSMvf" as Address;
  const result = await waveAt(sender, pet, "Miso");
  expect(result).toMatchObject({ outcome: "confirmed" });
  expect(mocks.act).toHaveBeenCalledWith("Wave at Miso", expect.any(Function));
  const build = mocks.act.mock.calls[0][1] as (signers: { owner: Address; payer: Address }) => unknown;
  build({ owner: "Visitor" as Address, payer: "Payer" as Address });
  expect(mocks.instruction).toHaveBeenCalledWith({
    visitor: "Visitor",
    payer: "Payer",
    pet,
    guestbook: "Guestbook111111111111111111111111111111",
  });
});
