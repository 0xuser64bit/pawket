import { scoreCard } from "@/server/card";
import { parseScoreCard } from "@/lib/play/share";

export const runtime = "nodejs";

export async function GET(request: Request) {
  const input = parseScoreCard(new URL(request.url).searchParams);
  if (!input) {
    return new Response("That score card is not one we can draw.", { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  const card = await scoreCard(input);
  card.headers.set("Cache-Control", "public, max-age=300, s-maxage=300");
  return card;
}
