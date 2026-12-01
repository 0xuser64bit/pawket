import "server-only";

import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { Fragment, isValidElement, type ReactElement, type ReactNode } from "react";
import { ImageResponse } from "next/og";
import { PawGlyph } from "@/components/pk/art";
import { PetArt, type PetForm, type PetPaint } from "@/components/pk/pet-art";
import { DAYLIGHT, type Tone } from "@/components/room3d/palette";
import { PERSONALITY_LABEL, SPECIES_LABEL, petLook } from "@/lib/game/appearance";
import { PetSpecies } from "@/lib/game/enums";
import { calculateLevelFromXp } from "@/lib/game/math";
import type { ScoreCardInput } from "@/lib/play/share";
import { badgeFacts } from "@/lib/pet/badge-facts";
import { storyFor } from "@/lib/pet/story";
import { projectGuestPet } from "@/lib/guest/pet";
import { toCompanionRecord, type ChainGuild, type PetOnChain } from "@/lib/solana/accounts";
import { iconPath } from "@/components/pk/icon";
import { formatUtcDate } from "@/lib/utils/format";
import { CREST_COLOURS, CREST_GLYPHS } from "@/lib/guilds/guild";

const PAINT: PetPaint = {
  ink: DAYLIGHT.edge,
  rim: DAYLIGHT.surface,
  coat: "",
  patch: "",
  eye: DAYLIGHT["pet-eye"],
  shine: DAYLIGHT["pet-shine"],
  blush: DAYLIGHT["pet-blush"],
  cream: DAYLIGHT["pet-cream"],
  cocoa: DAYLIGHT["pet-cocoa"],
  cloud: DAYLIGHT["pet-cloud"],
  cloudShade: DAYLIGHT["pet-cloud-shade"],
  pool: DAYLIGHT.pool,
  poolEdge: DAYLIGHT["pool-edge"],
  sun: DAYLIGHT.sun,
  sunEdge: DAYLIGHT["sun-edge"],
  sprout: DAYLIGHT.sprout,
  sproutEdge: DAYLIGHT["sprout-edge"],
  foil: DAYLIGHT["trim-foil"],
  glass: DAYLIGHT["trim-glass"],
  surface: DAYLIGHT.surface,
};
const COAT: Record<PetForm, [string, string]> = {
  cat: [DAYLIGHT.sun, DAYLIGHT["sun-edge"]],
  dog: [DAYLIGHT["trim-copper"], DAYLIGHT["pet-cocoa"]],
  bun: [DAYLIGHT["pet-cloud"], DAYLIGHT["pet-cloud-shade"]],
};
const SKY: Record<PetForm, string> = {
  cat: DAYLIGHT["sun-soft"],
  dog: DAYLIGHT["surface-sunk"],
  bun: DAYLIGHT["pool-soft"],
};

type Look = Omit<ReturnType<typeof petLook>, "seed">;
const SPECIES_LOOKS: Look[] = [
  { form: "cat", temper: "curious", feeling: "happy", wearing: null },
  { form: "dog", temper: "brave", feeling: "happy", wearing: "wool-scarf" },
  { form: "bun", temper: "cozy", feeling: "happy", wearing: null },
];

function lookOf(onChain: PetOnChain, now: Date = new Date()): Look {
  const record = toCompanionRecord(onChain);
  const { form, temper, feeling, wearing } = petLook(record, projectGuestPet(record, now).mood);
  return { form, temper, feeling, wearing };
}

let fonts: Promise<Array<{ name: string; data: Buffer; weight: 500 | 700 }>> | null = null;

function brandFonts() {
  fonts ??= Promise.all([
    readFile(join(process.cwd(), "src/fonts/Fraunces-700.ttf")),
    readFile(join(process.cwd(), "src/fonts/HankenGrotesk-500.ttf")),
  ]).then(([display, text]) => [
      { name: "Fraunces", data: display, weight: 700 as const },
      { name: "Hanken Grotesk", data: text, weight: 500 as const },
    ]).catch(() => {
      fonts = null;
      return [];
    });
  return fonts;
}

const escape = (value: string) => value.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const attribute = (prop: string) =>
  prop === "className" ? "class" : prop === "viewBox" || prop === "preserveAspectRatio" ? prop : prop.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`);

function markup(node: ReactNode): string {
  if (node == null || typeof node === "boolean") return "";
  if (typeof node === "string" || typeof node === "number") return escape(String(node));
  if (Array.isArray(node)) return node.map(markup).join("");
  if (!isValidElement(node)) return "";
  const element = node as ReactElement<Record<string, unknown> & { children?: ReactNode }>;
  if (element.type === Fragment) return markup(element.props.children);
  if (typeof element.type === "function") {
    return markup((element.type as (props: unknown) => ReactNode)(element.props));
  }
  const attrs = Object.entries(element.props)
    .filter(([key, value]) => key !== "children" && value != null && value !== false && typeof value !== "function")
    .map(([key, value]) => ` ${attribute(key)}="${escape(String(value))}"`)
    .join("");
  return `<${String(element.type)}${attrs}>${markup(element.props.children)}</${String(element.type)}>`;
}

export function petSvg(look: Look): string {
  return markup(
    <PetArt {...look} coat={COAT[look.form][0]} patch={COAT[look.form][1]} rim still colours={PAINT} />,
  ).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
}

function petImage(look: Look): string {
  return `data:image/svg+xml;base64,${Buffer.from(petSvg(look)).toString("base64")}`;
}

function pawImage(size: number): string {
  const svg = markup(<PawGlyph size={size} />)
    .replace(/var\(--([a-z-]+)\)/g, (_, token: string) => DAYLIGHT[token as Tone])
    .replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" ');
  return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
}

export function pawIcon(size: number): ImageResponse {
  const glyph = Math.round(size * 0.66);
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: DAYLIGHT["sun-soft"] }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={pawImage(glyph)} width={glyph} height={glyph} alt="" />
      </div>
    ),
    { width: size, height: size },
  );
}

function Pocket({ look, size }: { look: Look; size: number }) {
  return (
    <div
      style={{
        display: "flex",
        width: size,
        height: size,
        flexShrink: 0,
        borderRadius: size * 0.145,
        border: `${Math.round(size / 72)}px solid ${DAYLIGHT.edge}`,
        boxShadow: `${Math.round(size / 44)}px ${Math.round(size / 44)}px 0 ${DAYLIGHT.edge}`,
        background: SKY[look.form],
        overflow: "hidden",
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={petImage(look)} width={size - 12} height={size - 12} alt="" />
    </div>
  );
}

const nameSize = (name: string, [roomy, longer, longest]: readonly [number, number, number]) =>
  name.length <= 10 ? roomy : name.length <= 18 ? longer : longest;

function facts(onChain: PetOnChain): string[] {
  const { pet, passport } = onChain;
  return [
    `${SPECIES_LABEL[pet.species]} · ${PERSONALITY_LABEL[pet.personality]}`,
    `Level ${calculateLevelFromXp(pet.xp)} · ${passport.careCount} ${passport.careCount === 1 ? "care" : "cares"} · best run ${passport.bestStreak} ${passport.bestStreak === 1 ? "day" : "days"}`,
  ];
}

const mark = (text: string, fontSize: number) => (
  <div
    style={{
      display: "flex",
      padding: `${fontSize * 0.38}px ${fontSize * 0.77}px`,
      border: `3px solid ${DAYLIGHT["pool-edge"]}`,
      borderRadius: 14,
      background: DAYLIGHT["pool-soft"],
      color: DAYLIGHT["pool-edge"],
      fontSize,
      letterSpacing: 2,
    }}
  >
    {text}
  </div>
);

export const WIDE = { width: 1200, height: 630 };
const SQUARE = { width: 800, height: 800 };

export async function petCard(onChain: PetOnChain | null, shape: "wide" | "square"): Promise<ImageResponse> {
  const options = { ...(shape === "wide" ? WIDE : SQUARE), fonts: await brandFonts() };
  const base = {
    display: "flex",
    width: "100%",
    height: "100%",
    background: DAYLIGHT.ground,
    color: DAYLIGHT.edge,
    fontFamily: "Hanken Grotesk",
  } as const;
  const name = onChain?.pet.name ?? "Pawket";
  const lines = onChain ? facts(onChain) : ["A living companion", "Adopt one, care for it, keep it on Solana"];

  if (shape === "square") {
    return new ImageResponse(
      (
        <div style={{ ...base, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 28 }}>
          {onChain ? (
            <Pocket look={lookOf(onChain)} size={420} />
          ) : (
            <div style={{ display: "flex", gap: 28 }}>
              {SPECIES_LOOKS.map((look) => (
                <Pocket key={look.form} look={look} size={200} />
              ))}
            </div>
          )}
          <div style={{ fontFamily: "Fraunces", fontSize: nameSize(name, [84, 64, 52]), lineHeight: 1.05, maxWidth: 700, textAlign: "center" }}>{name}</div>
          <div style={{ fontSize: 30, color: DAYLIGHT["trim-cloth"] }}>{lines[onChain ? 1 : 0]}</div>
          {mark(onChain ? "ON SOLANA · PAWKET" : "ON SOLANA DEVNET", 24)}
        </div>
      ),
      options,
    );
  }

  if (!onChain) {
    return new ImageResponse(
      (
        <div style={{ ...base, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
          <div style={{ display: "flex", gap: 36 }}>
            {SPECIES_LOOKS.map((look) => (
              <Pocket key={look.form} look={look} size={230} />
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 22, marginTop: 8 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pawImage(112)} width={112} height={112} alt="" />
            <div style={{ fontFamily: "Fraunces", fontSize: 92, lineHeight: 1 }}>Pawket</div>
          </div>
          <div style={{ fontSize: 32, color: DAYLIGHT["trim-cloth"] }}>
            A living companion. Adopt one, care for it, keep it on Solana.
          </div>
        </div>
      ),
      options,
    );
  }

  return new ImageResponse(
    (
      <div style={{ ...base, alignItems: "center", padding: 72 }}>
        <Pocket look={lookOf(onChain)} size={440} />
        <div style={{ display: "flex", flexDirection: "column", marginLeft: 64, gap: 20, width: 552 }}>
          <div style={{ fontFamily: "Fraunces", fontSize: nameSize(name, [104, 76, 56]), lineHeight: 1.05 }}>{name}</div>
          {lines.map((line) => (
            <div key={line} style={{ fontSize: 34, color: DAYLIGHT["trim-cloth"] }}>
              {line}
            </div>
          ))}
          <div style={{ display: "flex", marginTop: 20 }}>{mark("ON SOLANA · PAWKET", 26)}</div>
        </div>
      </div>
    ),
    options,
  );
}

export async function keepsakeCard(onChain: PetOnChain, cluster: string): Promise<ImageResponse> {
  const { pet, passport } = onChain;
  const look = { ...lookOf(onChain), feeling: "happy" as const };
  const since = formatUtcDate(new Date(toCompanionRecord(onChain).createdAt));
  const numbers: Array<[string, string]> = [
    ["LEVEL", String(calculateLevelFromXp(pet.xp))],
    ["CARES", String(passport.careCount)],
    ["BEST RUN", `${passport.bestStreak} ${passport.bestStreak === 1 ? "day" : "days"}`],
  ];
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: SKY[look.form], fontFamily: "Hanken Grotesk", color: DAYLIGHT.edge }}>
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            width: 640,
            height: 736,
            padding: 32,
            background: DAYLIGHT.surface,
            border: `8px solid ${DAYLIGHT.edge}`,
            borderRadius: 52,
            boxShadow: `14px 14px 0 ${DAYLIGHT.edge}`,
          }}
        >
          <Pocket look={look} size={320} />
          <div style={{ fontFamily: "Fraunces", fontSize: nameSize(pet.name, [76, 58, 46]), lineHeight: 1.05, marginTop: 26, maxWidth: 560, textAlign: "center" }}>{pet.name}</div>
          <div style={{ fontSize: 28, color: DAYLIGHT["trim-cloth"], marginTop: 12 }}>
            {`${SPECIES_LABEL[pet.species]} · ${PERSONALITY_LABEL[pet.personality]}`}
          </div>
          <div style={{ display: "flex", gap: 14, marginTop: 24 }}>
            {numbers.map(([k, v]) => (
              <div key={k} style={{ display: "flex", flexDirection: "column", alignItems: "center", width: 172, padding: "10px 0", border: `3px solid ${DAYLIGHT.edge}`, borderRadius: 18, background: DAYLIGHT.ground }}>
                <div style={{ fontSize: 17, letterSpacing: 2, color: DAYLIGHT["trim-cloth"] }}>{k}</div>
                <div style={{ fontFamily: "Fraunces", fontSize: 34, lineHeight: 1.1 }}>{v}</div>
              </div>
            ))}
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", width: 552, marginTop: "auto", paddingTop: 18, borderTop: `3px dashed ${DAYLIGHT["trim-cloth"]}` }}>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={pawImage(36)} width={36} height={36} alt="" />
              <div style={{ fontFamily: "Fraunces", fontSize: 28 }}>Pawket keepsake</div>
            </div>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", fontSize: 18, letterSpacing: 1.5, color: DAYLIGHT["trim-cloth"] }}>
              <div>{`SINCE ${since.toUpperCase()}`}</div>
              <div>{`SOLANA ${cluster.toUpperCase()}`}</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...SQUARE, fonts: await brandFonts() },
  );
}

const SPECIES_LOOK: Record<PetSpecies, Look> = {
  [PetSpecies.LunaCat]: SPECIES_LOOKS[0],
  [PetSpecies.MossPup]: SPECIES_LOOKS[1],
  [PetSpecies.CloudBun]: SPECIES_LOOKS[2],
};

/**
 * A live badge for a pet kept on Solana: its portrait, level, mood, day, run
 * and care count, read from the record at draw time. Small enough to sit on a
 * page of the owner's own, and honest about being a snapshot: it is drawn from
 * a read, never from a promise of the future.
 */
export async function petBadge(onChain: PetOnChain, now: Date = new Date()): Promise<ImageResponse> {
  const { pet } = onChain;
  const facts = badgeFacts(onChain, now);
  const look = lookOf(onChain, now);
  const name = pet.name;
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          alignItems: "center",
          width: "100%",
          height: "100%",
          padding: "34px 40px",
          gap: 44,
          background: SKY[look.form],
          border: `8px solid ${DAYLIGHT.edge}`,
          borderRadius: 48,
          fontFamily: "Hanken Grotesk",
          color: DAYLIGHT.edge,
        }}
      >
        <Pocket look={look} size={288} />
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", height: 288, width: 380 }}>
          <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ fontFamily: "Fraunces", fontSize: nameSize(name, [72, 56, 44]), lineHeight: 1.05 }}>{name}</div>
            <div style={{ fontSize: 28, lineHeight: 1.2, color: DAYLIGHT["trim-cloth"] }}>
              {`Level ${facts.level} · ${facts.mood}`}
            </div>
            <div style={{ fontSize: 24, lineHeight: 1.2, color: DAYLIGHT["trim-cloth"] }}>
              {[facts.day, facts.stage].filter(Boolean).join(" · ")}
            </div>
            <div style={{ fontSize: 24, lineHeight: 1.2, color: DAYLIGHT["trim-cloth"] }}>
              {`${facts.run} · ${facts.cares}`}
            </div>
            {facts.best ? (
              <div style={{ fontSize: 20, lineHeight: 1.2, color: DAYLIGHT["trim-cloth"] }}>{facts.best}</div>
            ) : null}
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={pawImage(30)} width={30} height={30} alt="" />
            <div style={{ fontSize: 21, letterSpacing: 2, color: DAYLIGHT["trim-cloth"] }}>KEPT ON SOLANA · PAWKET</div>
          </div>
        </div>
      </div>
    ),
    { width: 800, height: 420, fonts: await brandFonts() },
  );
}

/**
 * A shareable card for one finished daily round: the game, the score in its
 * own words, the pet and the UTC day — and the promise the playground keeps,
 * that the round was the same for everyone. Drawn only from validated inputs;
 * the server reads nothing to make it.
 */
export async function scoreCard(card: ScoreCardInput): Promise<ImageResponse> {
  const look = { ...SPECIES_LOOK[card.species], feeling: "happy" as const };
  const score = card.game.unit(card.score);
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", alignItems: "center", justifyContent: "center", background: SKY[look.form], fontFamily: "Hanken Grotesk", color: DAYLIGHT.edge }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 56,
            width: 1064,
            height: 486,
            padding: "40px 64px",
            background: DAYLIGHT.surface,
            border: `8px solid ${DAYLIGHT.edge}`,
            borderRadius: 48,
            boxShadow: `14px 14px 0 ${DAYLIGHT.edge}`,
          }}
        >
          <Pocket look={look} size={300} />
          <div style={{ display: "flex", flexDirection: "column", width: 600 }}>
            <div style={{ fontSize: 26, letterSpacing: 3, color: DAYLIGHT["trim-cloth"] }}>
              {`TODAY'S ${card.game.name.toUpperCase()} · ${card.day}`}
            </div>
            <div style={{ fontFamily: "Fraunces", fontSize: score.length <= 8 ? 96 : 72, lineHeight: 1.05, marginTop: 18 }}>
              {score}
            </div>
            <div style={{ fontSize: 30, color: DAYLIGHT["trim-cloth"], marginTop: 16 }}>
              {`With ${card.name}. The same round for everyone today.`}
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: "auto", paddingTop: 18, borderTop: `3px dashed ${DAYLIGHT["trim-cloth"]}` }}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pawImage(34)} width={34} height={34} alt="" />
                <div style={{ fontFamily: "Fraunces", fontSize: 26 }}>Pawket playground</div>
              </div>
              <div style={{ fontSize: 18, letterSpacing: 1.5, color: DAYLIGHT["trim-cloth"] }}>PAWKET.WORLD</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { ...WIDE, fonts: await brandFonts() },
  );
}

/**
 * A shareable view of the life so far. It draws only lifetime totals the
 * Passport already holds; it never turns the eight-care ring into a
 * month-by-month history it cannot support.
 */
export async function storyCard(
  onChain: PetOnChain,
  extras: { waves: number; guildName?: string | null; guildSince?: string | null },
  now: Date = new Date(),
): Promise<ImageResponse> {
  const { pet, passport } = onChain;
  const story = storyFor(
    {
      name: pet.name,
      createdAt: new Date(pet.birthTimestamp * 1000).toISOString(),
      careCount: passport.careCount,
      plays: passport.plays,
      bestStreak: passport.bestStreak,
      waves: extras.waves,
      guildName: extras.guildName,
      guildSince: extras.guildSince,
    },
    now,
  );
  const facts = badgeFacts(onChain, now);
  const marks = [
    facts.day,
    facts.stage,
    facts.cares,
    passport.plays > 0 ? `${passport.plays} ${passport.plays === 1 ? "round" : "rounds"}` : null,
    extras.waves > 0 ? `${extras.waves} ${extras.waves === 1 ? "wave" : "waves"}` : null,
  ].filter((value): value is string => Boolean(value));
  const look = lookOf(onChain, now);
  return new ImageResponse(
    (
      <div
        style={{
          display: "flex",
          width: "100%",
          height: "100%",
          alignItems: "center",
          justifyContent: "center",
          background: SKY[look.form],
          fontFamily: "Hanken Grotesk",
          color: DAYLIGHT.edge,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 56,
            width: 1064,
            height: 486,
            padding: "40px 64px",
            background: DAYLIGHT.surface,
            border: `8px solid ${DAYLIGHT.edge}`,
            borderRadius: 48,
            boxShadow: `14px 14px 0 ${DAYLIGHT.edge}`,
          }}
        >
          <Pocket look={look} size={300} />
          <div style={{ display: "flex", flexDirection: "column", width: 600 }}>
            <div style={{ fontSize: 22, letterSpacing: 3, color: DAYLIGHT["trim-cloth"] }}>THE STORY SO FAR</div>
            <div style={{ fontFamily: "Fraunces", fontSize: nameSize(pet.name, [64, 52, 42]), lineHeight: 1.05, marginTop: 10 }}>
              {pet.name}
            </div>
            <div style={{ fontSize: 23, lineHeight: 1.3, color: DAYLIGHT["trim-cloth"], marginTop: 12 }}>{story.lead}</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 18 }}>
              {marks.map((text) => <Fragment key={text}>{mark(text, 20)}</Fragment>)}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginTop: "auto",
                paddingTop: 18,
                borderTop: `3px dashed ${DAYLIGHT["trim-cloth"]}`,
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={pawImage(34)} width={34} height={34} alt="" />
                <div style={{ fontFamily: "Fraunces", fontSize: 26 }}>Pawket</div>
              </div>
              <div style={{ fontSize: 18, letterSpacing: 1.5, color: DAYLIGHT["trim-cloth"] }}>KEPT ON SOLANA</div>
            </div>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630, fonts: await brandFonts() },
  );
}

const CREST_TONE: Record<(typeof CREST_COLOURS)[number]["id"], [Tone, Tone]> = {
  bloom: ["bloom", "ink-inverse"],
  pool: ["pool", "on-sun"],
  sprout: ["sprout", "on-sun"],
  sun: ["sun", "on-sun"],
  copper: ["trim-copper", "ink-inverse"],
  glass: ["trim-glass", "ink-inverse"],
};

export async function guildCard(guild: ChainGuild, shape: "square" | "wide" = "square"): Promise<ImageResponse> {
  const [fill, on] = CREST_TONE[CREST_COLOURS[guild.colour]?.id ?? "bloom"];
  const glyph = CREST_GLYPHS[guild.crest] ?? "paw";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="220" height="220" fill="none" stroke="${DAYLIGHT[on]}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${iconPath(glyph)}"/></svg>`;
  const crest = (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        width: 300,
        height: 330,
        background: DAYLIGHT[fill],
        border: `10px solid ${DAYLIGHT[on]}`,
        borderRadius: "34px 34px 46% 46%",
        boxShadow: `12px 12px 0 ${DAYLIGHT.edge}`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={`data:image/svg+xml;utf8,${encodeURIComponent(svg)}`} width={220} height={220} alt="" />
    </div>
  );
  const count = `${guild.memberCount} ${guild.memberCount === 1 ? "PET" : "PETS"} · A GUILD ON SOLANA`;
  const base = { display: "flex", width: "100%", height: "100%", background: DAYLIGHT.ground, color: DAYLIGHT.edge, fontFamily: "Hanken Grotesk" } as const;

  if (shape === "wide") {
    return new ImageResponse(
      (
        <div style={{ ...base, alignItems: "center", padding: "0 88px", gap: 72 }}>
          {crest}
          <div style={{ display: "flex", flexDirection: "column", gap: 22, width: 652 }}>
            <div style={{ fontFamily: "Fraunces", fontSize: nameSize(guild.name, [100, 80, 60]), lineHeight: 1.05 }}>{guild.name}</div>
            {guild.motto ? <div style={{ fontSize: 34, color: DAYLIGHT["trim-cloth"] }}>{guild.motto}</div> : null}
            <div style={{ display: "flex", marginTop: 14 }}>{mark(count, 24)}</div>
          </div>
        </div>
      ),
      { ...WIDE, fonts: await brandFonts() },
    );
  }

  return new ImageResponse(
    (
      <div style={{ ...base, flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 26 }}>
        {crest}
        <div style={{ fontFamily: "Fraunces", fontSize: nameSize(guild.name, [80, 64, 48]), lineHeight: 1.05, maxWidth: 700, textAlign: "center" }}>{guild.name}</div>
        {guild.motto ? <div style={{ fontSize: 30, color: DAYLIGHT["trim-cloth"], maxWidth: 680, textAlign: "center" }}>{guild.motto}</div> : null}
        {mark(count, 24)}
      </div>
    ),
    { ...SQUARE, fonts: await brandFonts() },
  );
}
