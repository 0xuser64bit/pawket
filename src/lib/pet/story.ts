import { lifeStageView } from "@/lib/game/lifestage";
import { formatUtcDate } from "@/lib/utils/format";

/**
 * The pet's life so far, told from the record. Every number is a lifetime
 * total already on the Passport; the last eight cares are the only dated
 * events, so this never invents a month-by-month history.
 */

export interface StoryInput {
  name: string;
  createdAt: string;
  careCount: number;
  plays: number;
  bestStreak: number;
  waves: number;
  guildName?: string | null;
  guildSince?: string | null;
}

export interface StoryChapter {
  id: string;
  kicker: string;
  title: string;
  line: string;
}

export interface PetStory {
  lead: string;
  chapters: StoryChapter[];
}

export function storyFor(input: StoryInput, now: Date = new Date()): PetStory {
  const life = lifeStageView(input.createdAt, now);
  const name = input.name;
  const since = formatUtcDate(input.createdAt);
  const lead = !since
    ? `${name}'s record starts here.`
    : life
      ? `${name} came home on ${since}. Today is day ${life.dayCount} together.`
      : `${name} came home on ${since}.`;

  const chapters: StoryChapter[] = [
    {
      id: "keeping",
      kicker: "The keeping",
      title: input.careCount === 1 ? "One care" : `${input.careCount} cares`,
      line: input.careCount === 0
        ? "No care has been written yet. The first one starts the record."
        : `${input.careCount === 1 ? "One care" : `${input.careCount} cares`}, each a transaction signed for ${name}.`,
    },
  ];

  if (input.bestStreak > 0) {
    chapters.push({
      id: "run",
      kicker: "The longest run",
      title: `${input.bestStreak} ${input.bestStreak === 1 ? "day" : "days"} in a row`,
      line: "The longest run written on the Passport, so far.",
    });
  }

  if (input.plays > 0) {
    chapters.push({
      id: "rounds",
      kicker: "The rounds",
      title: `${input.plays} ${input.plays === 1 ? "round" : "rounds"}`,
      line: "The same daily rounds, played together.",
    });
  }

  if (input.waves > 0) {
    chapters.push({
      id: "neighbours",
      kicker: "The neighbours",
      title: `${input.waves} ${input.waves === 1 ? "wave" : "waves"}`,
      line: `${input.waves === 1 ? "One visitor has" : `${input.waves} visitors have`} waved at ${name}.`,
    });
  }

  if (input.guildName) {
    const joined = input.guildSince ? formatUtcDate(input.guildSince) : "";
    chapters.push({
      id: "guild",
      kicker: "The guild",
      title: input.guildName,
      line: joined
        ? `${name} joined ${input.guildName} on ${joined}.`
        : `${name} is a member of ${input.guildName}.`,
    });
  }

  if (life) {
    chapters.push({
      id: "today",
      kicker: "Today",
      title: life.stage.label,
      line: life.stage.says,
    });
  }

  return { lead, chapters };
}
