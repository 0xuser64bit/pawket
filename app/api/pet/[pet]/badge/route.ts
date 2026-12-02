import { isAddress } from "@solana/kit";
import { petBadge } from "@/server/card";
import { readPet } from "@/server/solana";

export const runtime = "nodejs";

type Props = { params: Promise<{ pet: string }> };

export async function GET(request: Request, { params }: Props) {
  const url = new URL(request.url);
  if (url.search) return Response.redirect(new URL(url.pathname, url), 308);
  const { pet } = await params;
  const onChain = isAddress(pet) ? await readPet(pet).catch(() => undefined) : null;
  if (onChain === undefined) return new Response("Solana did not answer. Try again.", { status: 503, headers: { "Cache-Control": "no-store" } });
  if (!onChain) return new Response("No pet lives at that address.", { status: 404, headers: { "Cache-Control": "public, max-age=300, s-maxage=300" } });
  const badge = await petBadge(onChain);
  // A snapshot of a record that changes with every confirmed care: brief in
  // the browser, a little longer behind the shared cache, never a promise.
  badge.headers.set("Cache-Control", "public, max-age=60, s-maxage=300");
  badge.headers.set("Access-Control-Allow-Origin", "*");
  return badge;
}
