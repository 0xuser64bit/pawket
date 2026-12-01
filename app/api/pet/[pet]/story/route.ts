import { isAddress } from "@solana/kit";
import { storyCard } from "@/server/card";
import { readGuildAt, readGuestbook, readPet } from "@/server/solana";

export const runtime = "nodejs";

type Props = { params: Promise<{ pet: string }> };

export async function GET(request: Request, { params }: Props) {
  const url = new URL(request.url);
  if (url.search) return Response.redirect(new URL(url.pathname, url), 308);
  const { pet } = await params;
  if (!isAddress(pet)) return new Response("No pet lives at that address.", { status: 404, headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } });
  const onChain = await readPet(pet).catch(() => undefined);
  if (onChain === undefined) return new Response("Solana did not answer. Try again.", { status: 503, headers: { "Cache-Control": "no-store" } });
  if (!onChain) return new Response("No pet lives at that address.", { status: 404, headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } });
  const [guestbook, guild] = await Promise.all([
    readGuestbook(onChain.pet.address).catch(() => null),
    onChain.member ? readGuildAt(onChain.member.guild).catch(() => null) : null,
  ]);
  const image = await storyCard(
    onChain,
    {
      waves: guestbook?.waves ?? 0,
      guildName: guild?.name ?? null,
      guildSince: onChain.member ? new Date(onChain.member.joinedAt * 1000).toISOString() : null,
    },
  );
  image.headers.set("Cache-Control", "public, max-age=60, s-maxage=300");
  return image;
}
