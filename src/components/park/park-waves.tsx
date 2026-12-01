"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import type { Address } from "@solana/kit";
import { useRequest } from "@solana/react";
import { Button, Chip, PetArt, Problem, SectionLabel, Waiting, type Feeling, type PetForm, type Temper } from "@/components/pk";
import { NavLink as Link } from "@/components/pk/nav-link";
import { WalletSheet } from "@/components/wallet/wallet-sheet";
import { waveAt } from "@/components/pet/wave";
import { fetchGuestbook, type ChainGuestbook } from "@/lib/solana/accounts";
import { rpc, useConnected } from "@/lib/solana/browser-client";
import { rentWaits, usePawketSend, useSponsor } from "@/lib/solana/use-send";

export interface ParkNeighbour {
  address: Address;
  name: string;
  owner: Address;
  look: { form: PetForm; temper: Temper; feeling: Feeling; wearing: string | null; seed: string };
  level: number;
  out: boolean;
}

type BookRead = { ok: true; book: ChainGuestbook | null } | { ok: false };

const DAY_SECONDS = 86_400;

/**
 * A small, changing window of neighbours with the wave directly in reach.
 * Guestbooks are read only after a wallet is connected; a failed read is
 * unknown, never "you have not waved".
 */
export function ParkWaves({ neighbours, today }: { neighbours: ParkNeighbour[]; today: number }) {
  const connected = useConnected();
  const me = (connected?.account.address as Address | undefined) ?? null;
  const sender = usePawketSend();
  const sponsor = useSponsor();
  const waits = rentWaits(sponsor.data);
  const router = useRouter();
  const [connecting, setConnecting] = useState(false);
  const [sending, setSending] = useState<string | null>(null);
  const [waved, setWaved] = useState<ReadonlySet<string>>(() => new Set());

  const readBooks = useCallback(async (): Promise<BookRead[]> => {
    const results = await Promise.allSettled(neighbours.map((pet) => fetchGuestbook(rpc, pet.address)));
    return results.map((result) => (result.status === "fulfilled" ? { ok: true, book: result.value } : { ok: false }));
  }, [neighbours]);
  const books = useRequest(me ? readBooks : null);
  const checking = me !== null && books.status === "fetching";
  const readFailed = books.status === "error" || (books.status === "success" && Boolean(books.data?.some((read) => !read.ok)));

  function bookAt(index: number): ChainGuestbook | null {
    if (books.status !== "success") return null;
    const read = books.data?.[index];
    return read?.ok ? read.book : null;
  }

  function wavedToday(index: number): boolean {
    const book = bookAt(index);
    return me !== null && book !== null && book.recent.some((mark) => mark.visitor === me && Math.floor(mark.at / DAY_SECONDS) === today);
  }

  async function wave(pet: ParkNeighbour) {
    if (sender.busy || sending) return;
    setSending(pet.address);
    try {
      const result = await waveAt(sender, pet.address, pet.name);
      if (result?.outcome === "confirmed") {
        setWaved((previous) => new Set(previous).add(pet.address));
        books.refresh();
        router.refresh();
      }
    } finally {
      setSending(null);
    }
  }

  if (neighbours.length === 0) return null;

  return (
    <section className="pk-parkwaves" aria-labelledby="pk-parkwaves-title">
      <div className="pk-parkwaves__head">
        <div>
          <SectionLabel>
            <span id="pk-parkwaves-title">Neighbours to notice</span>
          </SectionLabel>
          <p className="caption pk-faint">A few pets to wave at today. The window turns with the UTC day.</p>
        </div>
        <Chip label="A wave changes nothing" tone="plain" icon="paw" />
      </div>

      {checking ? <Waiting label="Checking today's guestbooks" inline /> : null}
      {readFailed ? (
        <Problem small>
          Solana did not answer when this page asked who has waved today. The neighbours are still here; their
          guestbooks are not.{" "}
          <button
            type="button"
            className="pk-linkish"
            disabled={books.status === "fetching"}
            onClick={() => books.refresh()}
          >
            Ask again
          </button>
        </Problem>
      ) : null}

      <ul className="pk-parkwaves__list">
        {neighbours.map((pet, index) => {
          const mine = me === pet.owner;
          const already = mine || waved.has(pet.address) || wavedToday(index);
          const pending = sending === pet.address;
          return (
            <li key={pet.address} className="pk-parkwave">
              <Link href={`/pet/${pet.address}`} className="pk-parkwave__pet" transitionTypes={["nav-forward"]}>
                <span className="pk-avatar" aria-hidden="true">
                  <PetArt {...pet.look} still />
                </span>
                <span className="pk-fill">
                  <span className="title">{pet.name}</span>
                  <span className="caption pk-faint">
                    Level {pet.level} · {pet.out ? "out today" : "in the park"}
                  </span>
                </span>
              </Link>
              {mine ? (
                <Chip label="Yours" tone="plain" icon="home" />
              ) : already ? (
                <Chip label="Waved today" tone="pool" icon="check" />
              ) : me === null ? (
                <Button label="Wave" icon="paw" tone="quiet" size="sm" onClick={() => setConnecting(true)} />
              ) : (
                <Button
                  label={pending ? "Waving…" : "Wave"}
                  icon="paw"
                  tone="pool"
                  size="sm"
                  aria-label={`Wave at ${pet.name}`}
                  disabled={sender.busy || checking || readFailed || waits || !connected?.signer || sending !== null}
                  onClick={() => void wave(pet)}
                />
              )}
            </li>
          );
        })}
      </ul>

      <p className="caption pk-faint">
        Once a day to a pet that is not yours.{" "}
        {sponsor.data?.available ? "Pawket pays the fee." : waits ? "Waves wait until Pawket can pay for them again." : null} A
        wave changes nothing about them.
      </p>

      {connecting ? (
        <WalletSheet
          why="Connect your wallet to wave at a neighbour. The browser linked to your Pawket Wallet signs the wave; connecting signs nothing."
          onDismiss={() => setConnecting(false)}
        />
      ) : null}
    </section>
  );
}
