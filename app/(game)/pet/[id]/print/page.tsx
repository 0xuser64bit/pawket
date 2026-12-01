import type { Metadata } from "next";
import { isAddress } from "@solana/kit";
import { BackLink, Banner, ReadFailure, Screen } from "@/components/pk";
import { PrintButton } from "@/components/pet/print-button";
import { getPublicEnv } from "@/config/env";
import { formatUtcDate } from "@/lib/utils/format";
import { readPet } from "@/server/solana";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Print a card",
  robots: { index: false, follow: false },
};

type Props = { params: Promise<{ id: string }> };

export default async function PrintPetPage({ params }: Props) {
  const { id } = await params;
  if (!isAddress(id)) {
    return (
      <Screen width="narrow" className="pk-print">
        <BackLink label="Pets on Solana" href="/park" />
        <Banner heading="h1" tone="info" title="No pet lives at that address" body="Nothing on Solana answers to it in Pawket's program." />
      </Screen>
    );
  }

  let onChain;
  try {
    onChain = await readPet(id);
  } catch {
    return (
      <Screen width="narrow" className="pk-print">
        <BackLink label="Pets on Solana" href="/park" />
        <ReadFailure heading="h1" body="This page could not read the pet just now. Trying again only reads its record." />
      </Screen>
    );
  }
  if (!onChain) {
    return (
      <Screen width="narrow" className="pk-print">
        <BackLink label="Pets on Solana" href="/park" />
        <Banner heading="h1" tone="info" title="No pet lives at that address" body="Nothing on Solana answers to it in Pawket's program." />
      </Screen>
    );
  }

  const name = onChain.pet.name;
  const adopted = formatUtcDate(new Date(onChain.pet.birthTimestamp * 1000).toISOString());
  const url = `${getPublicEnv().appUrl}/pet/${id}`;
  return (
    <Screen width="narrow" className="pk-print">
      <div className="pk-print__actions">
        <BackLink label={`Back to ${name}`} href={`/pet/${id}`} />
        <PrintButton />
      </div>
      <figure className="pk-print__card">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={`/api/pet/${id}/story`} alt={`${name}, the story so far`} width={1200} height={630} />
        <figcaption>
          <span className="title">{name}</span>
          <span className="caption pk-faint">
            Kept on Solana since {adopted} · <span style={{ overflowWrap: "anywhere" }}>{url}</span>
          </span>
        </figcaption>
      </figure>
      <p className="caption pk-faint pk-print__note">
        Print at home, or choose “Save as PDF” in the print dialog. The card is a snapshot of the Passport; the link is
        the live record.
      </p>
    </Screen>
  );
}
