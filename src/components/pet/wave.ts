import type { Address } from "@solana/kit";
import { getWaveInstruction } from "@/lib/solana/instructions";
import { deriveGuestbookPda } from "@/lib/solana/pda";
import type { SendResult } from "@/lib/solana/send";
import type { PawketSender } from "@/lib/solana/use-send";

/**
 * The one in-app way to compose a wave. The Passport, visit room and Park all
 * call this, so every wave has the same label, the same instruction and the
 * same receipt. It is still sent only through `usePawketSend`.
 */
export async function waveAt(
  sender: Pick<PawketSender, "act">,
  pet: Address,
  name: string,
): Promise<SendResult | null> {
  const guestbook = (await deriveGuestbookPda(pet)).address;
  return sender.act(`Wave at ${name}`, ({ owner: visitor, payer }) => [
    getWaveInstruction({ visitor, payer, pet, guestbook }),
  ]);
}
