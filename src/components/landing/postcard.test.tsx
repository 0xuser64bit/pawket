import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { PAW } from "@/components/pk/art";
import { PawTrail, Postmark } from "./postcard";

describe("the landing postcard", () => {
  it("stamps the house and the room", () => {
    const html = renderToStaticMarkup(<Postmark />);
    expect(html).toContain("PAWKET");
    expect(html).toContain("FROM THE ROOM");
  });

  it("walks the brand paw across the card", () => {
    const html = renderToStaticMarkup(<PawTrail />);
    expect(html.match(/class="pk-postcard__print"/g)).toHaveLength(5);
    for (const d of [...PAW.beans, PAW.heart]) expect(html).toContain(d);
  });
});
