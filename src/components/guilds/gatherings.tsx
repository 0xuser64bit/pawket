"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRequest } from "@solana/react";
import type { Address } from "@solana/kit";
import { Choice, DateTimeField, Button, Chip, Field, Row, Stack, Problem, Waiting } from "@/components/pk";
import { useCompanion } from "@/lib/companion/use-companion";
import { record } from "@/lib/analytics/events";
import { yourPlace } from "./yours";
import { fetchPetRsvps, readMany, type ChainEvent, type ChainPoll, type ChainRsvp } from "@/lib/solana/accounts";
import { rpc } from "@/lib/solana/browser-client";
import {
  getCheckInInstruction,
  getCreateEventInstruction,
  getCreatePollInstruction,
  getRsvpInstruction,
  getVoteInstruction,
} from "@/lib/solana/instructions";
import { deriveBallotPda, deriveEventPda, deriveMemberPda, derivePollPda, deriveRsvpPda } from "@/lib/solana/pda";
import { GATHERING_LIMITS, PAWKET_ACCOUNTS } from "@/lib/solana/program";
import { RITUALS, nextRitualStart } from "@/lib/guilds/rituals";
import { rentWaits, useSponsor, usePawketSend } from "@/lib/solana/use-send";
import { useMounted } from "@/lib/utils/use-mounted";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function when(seconds: number): string {
  const d = new Date(seconds * 1000);
  const hh = String(d.getUTCHours()).padStart(2, "0");
  const mm = String(d.getUTCMinutes()).padStart(2, "0");
  return `${WEEKDAYS[d.getUTCDay()]} ${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}, ${hh}:${mm} UTC`;
}

const localWhen = (seconds: number) =>
  new Intl.DateTimeFormat(undefined, { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZoneName: "short" }).format(
    new Date(seconds * 1000),
  );

export function GuildGatherings({
  guild,
  events,
  polls,
}: {
  guild: { address: string; name: string; founderPet: string };
  events: ChainEvent[];
  polls: ChainPoll[];
}) {
  const companion = useCompanion();
  const sender = usePawketSend();
  const sponsor = useSponsor();
  const waits = rentWaits(sponsor.data);
  const mounted = useMounted();
  const at = (seconds: number) => (mounted ? localWhen(seconds) : when(seconds));
  const router = useRouter();
  const [now, setNow] = useState(() => Math.floor(Date.now() / 1000));
  useEffect(() => {
    const boundaries = [
      ...events.flatMap((event) => [event.startsAt - GATHERING_LIMITS.checkInEarlySeconds, event.endsAt]),
      ...polls.map((poll) => poll.closesAt),
    ];
    let timer: ReturnType<typeof setTimeout> | undefined;
    const refresh = () => {
      clearTimeout(timer);
      const current = Date.now();
      setNow(Math.floor(current / 1000));
      const next = Math.min(...boundaries.filter((boundary) => boundary * 1000 > current));
      if (Number.isFinite(next)) timer = setTimeout(refresh, Math.min(next * 1000 - current, 2_147_483_647));
    };
    const resume = () => {
      if (document.visibilityState === "visible") refresh();
    };
    refresh();
    window.addEventListener("focus", resume);
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", resume);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [events, polls]);
  const owner = companion.owner;
  const mine = useMemo(() => companion.owned.filter((entry) => entry.member?.guild === guild.address), [companion.owned, guild.address]);
  const founder = yourPlace(companion, guild).founded;

  const readMine = useCallback(async () => {
    const rsvps = (await Promise.all(mine.map((entry) => fetchPetRsvps(rpc, entry.pet.address)))).flat();
    const ballots = await Promise.all(polls.map(async (poll) => (await deriveBallotPda(poll.address, owner!)).address));
    const accounts = await readMany(rpc, ballots);
    const voted = new Map<string, number>();
    accounts.forEach((account, i) => {
      if (account.exists && account.data.length >= PAWKET_ACCOUNTS.ballot.size) voted.set(polls[i].address, account.data[8 + 32 * 4]);
    });
    return { rsvps, voted };
  }, [owner, mine, polls]);
  const records = useRequest(owner ? readMine : null);
  const rsvps: ChainRsvp[] = records.data?.rsvps ?? [];
  const voted = records.data?.voted ?? new Map<string, number>();
  const personalReady = records.status === "success";

  const done = () => {
    records.refresh();
    router.refresh();
  };

  async function going(event: ChainEvent, pet: Address) {
    const member = (await deriveMemberPda(pet)).address;
    const rsvp = (await deriveRsvpPda(event.address, pet)).address;
    const result = await sender.act(`Going to ${event.title}`, ({ owner: signer, payer }) => [
      getRsvpInstruction({ owner: signer, payer, pet, member, event: event.address, rsvp }),
    ]);
    if (result?.outcome === "confirmed") done();
  }

  async function checkIn(event: ChainEvent, pet: Address) {
    const rsvp = (await deriveRsvpPda(event.address, pet)).address;
    const member = (await deriveMemberPda(pet)).address;
    const result = await sender.act(`Check in at ${event.title}`, ({ owner: signer }) => [
      getCheckInInstruction({ owner: signer, pet, event: event.address, rsvp, member }),
    ]);
    if (result?.outcome === "confirmed") {
      record({ name: "gathering_checked_in" });
      done();
    }
  }

  async function vote(poll: ChainPoll, option: number) {
    const pet = mine[0]?.pet.address;
    if (!pet || !owner) return;
    const member = (await deriveMemberPda(pet)).address;
    const ballot = (await deriveBallotPda(poll.address, owner)).address;
    const result = await sender.act(`Vote “${poll.options[option]}”`, ({ owner: signer, payer }) => [
      getVoteInstruction({ owner: signer, payer, pet, member, poll: poll.address, ballot, option }),
    ]);
    if (result?.outcome === "confirmed") done();
  }

  const upcoming = events.filter((event) => event.endsAt > now);
  const past = events.filter((event) => event.endsAt <= now).slice(-3).reverse();
  const open = polls.filter((poll) => now < poll.closesAt);
  const closed = polls.filter((poll) => now >= poll.closesAt).slice(0, 2);

  return (
    <section className="pk-whats-on" aria-labelledby="pk-whats-on">
      <div className="pk-spread">
        <h2 id="pk-whats-on" className="display-s">
          What&apos;s on
        </h2>
        <span className="caption pk-faint">
          Kept on Solana{sponsor.data?.available ? " · Pawket pays the fee" : waits ? " · new RSVPs and votes wait for Pawket's sponsor" : ""}
        </span>
      </div>

      {owner && records.status === "fetching" ? <Waiting label="Reading your RSVPs and votes" inline /> : null}
      {owner && records.error ? (
        <Problem small>
          Solana did not answer when this page asked for your RSVPs and votes.{" "}
          <button type="button" className="pk-linkish" disabled={records.status === "fetching"} onClick={() => records.refresh()}>
            Ask again
          </button>
        </Problem>
      ) : null}

      {upcoming.length === 0 && open.length === 0 ? (
        <div className="pk-whats-on__empty">
          <p className="body-sm pk-muted">
            {past.length || closed.length ? "Nothing coming up." : "Nothing planned yet."}{" "}
            {founder
              ? `Plan the ${past.length ? "next" : "first"} event, or ask the guild something, below.`
              : `When ${guild.name}'s founder plans an event or asks a question, it is here.`}
          </p>
        </div>
      ) : null}

      {upcoming.map((event) => {
        const live = now >= event.startsAt - GATHERING_LIMITS.checkInEarlySeconds && now <= event.endsAt;
        const day = new Date(event.startsAt * 1000);
        const date = new Intl.DateTimeFormat(mounted ? undefined : "en-US", { weekday: "short", month: "short", day: "numeric", ...(mounted ? {} : { timeZone: "UTC" }) }).formatToParts(day);
        const part = (type: Intl.DateTimeFormatPartTypes) => date.find((entry) => entry.type === type)?.value;
        return (
          <article key={event.address} className={live ? "pk-event pk-event--live" : "pk-event"}>
            <div className="pk-event__date" aria-hidden="true">
              <span className="pk-event__month">{part("month")}</span>
              <span className="pk-event__day">{part("day")}</span>
              <span className="pk-event__weekday">{part("weekday")}</span>
            </div>
            <div className="pk-event__body">
              <div className="pk-spread">
                <h3 className="title">{event.title}</h3>
                {live ? <Chip label="On now" tone="pool" icon="clock" /> : null}
              </div>
              {event.note ? <p className="body-sm pk-muted">{event.note}</p> : null}
              <p className="caption pk-faint">
                {at(event.startsAt)} until {at(event.endsAt)} · {event.going} going · {event.came} came
              </p>
              {mine.length && personalReady ? (
                <Row gap={2} wrap>
                  {mine.map((entry) => {
                    const said = rsvps.find((rsvp) => rsvp.event === event.address && rsvp.pet === entry.pet.address);
                    if (said?.came) return <Chip key={entry.pet.address} label={`${entry.pet.name} came`} tone="pool" icon="check" />;
                    if (said) {
                      return live ? (
                        <Button
                          key={entry.pet.address}
                          label={`Check in ${entry.pet.name}`}
                          tone="bloom"
                          size="sm"
                          disabled={sender.busy}
                          onClick={() => void checkIn(event, entry.pet.address)}
                        />
                      ) : (
                        <Chip key={entry.pet.address} label={`${entry.pet.name} is going`} tone="bloom" icon="check" />
                      );
                    }
                    return (
                      <Button
                        key={entry.pet.address}
                        label={`Going with ${entry.pet.name}`}
                        tone="quiet"
                        size="sm"
                        disabled={sender.busy || !companion.canSign || waits}
                        onClick={() => void going(event, entry.pet.address)}
                      />
                    );
                  })}
                </Row>
              ) : null}
            </div>
          </article>
        );
      })}

      {[...open, ...closed].map((poll) => {
        const shut = now >= poll.closesAt;
        const mineVote = voted.get(poll.address);
        const total = poll.votes.reduce((sum, count) => sum + count, 0);
        const most = Math.max(1, ...poll.votes);
        const canVote = personalReady && mine.length > 0 && mineVote === undefined && !shut;
        return (
          <article key={poll.address} className="pk-poll">
            <div className="pk-spread">
              <h3 className="title">{poll.question}</h3>
              <Chip label={shut ? "Closed" : `Until ${at(poll.closesAt)}`} icon="vote" />
            </div>
            <ul className="pk-poll__options">
              {poll.options.map((option, i) => {
                const fill = (
                  <>
                    <span className="pk-poll__bar" style={{ width: `${(poll.votes[i] / most) * 100}%` }} aria-hidden="true" />
                    <span className="pk-poll__label">
                      {option}
                      {mineVote === i ? <span className="caption pk-faint"> · your vote</span> : null}
                    </span>
                    <span className="amount-sm">{poll.votes[i]}</span>
                  </>
                );
                return (
                  <li key={option + i}>
                    {canVote ? (
                      <button
                        type="button"
                        className="pk-poll__option pk-poll__option--vote"
                        disabled={sender.busy || !companion.canSign || waits}
                        aria-label={`Vote ${option}, ${poll.votes[i]} so far`}
                        onClick={() => void vote(poll, i)}
                      >
                        {fill}
                      </button>
                    ) : (
                      <div className={mineVote === i ? "pk-poll__option pk-poll__option--mine" : "pk-poll__option"}>{fill}</div>
                    )}
                  </li>
                );
              })}
            </ul>
            <p className="caption pk-faint">
              {total} {total === 1 ? "vote" : "votes"}, one per wallet with a pet in {guild.name}
              {canVote ? ". Tap an answer to vote." : "."}
            </p>
          </article>
        );
      })}

      {past.length ? (
        <p className="caption pk-faint">Before: {past.map((event) => `${event.title} (${event.came} came)`).join(" · ")}</p>
      ) : null}

      {founder ? <FounderDesk guild={guild} sender={sender} onDone={done} /> : null}
    </section>
  );
}

function FounderDesk({
  guild,
  sender,
  onDone,
}: {
  guild: { address: string; name: string; founderPet: string };
  sender: ReturnType<typeof usePawketSend>;
  onDone: () => void;
}) {
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [start, setStart] = useState("");
  const [hours, setHours] = useState("1");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState(["", "", "", ""]);
  const [days, setDays] = useState("3");
  const [problem, setProblem] = useState<string>();
  const waits = rentWaits(useSponsor().data);

  async function plan() {
    const startsAt = Math.floor(new Date(start).getTime() / 1000);
    if (!Number.isFinite(startsAt)) return setProblem("Choose when it starts.");
    const endsAt = startsAt + Math.round(Number(hours) * 3600);
    setProblem(undefined);
    const event = (await deriveEventPda(guild.address, startsAt)).address;
    const founderMember = (await deriveMemberPda(guild.founderPet)).address;
    try {
      const result = await sender.act(`Plan ${title.trim()}`, ({ owner, payer }) => [
        getCreateEventInstruction({ owner, payer, guild: guild.address, event, founderMember, id: startsAt, title, note, startsAt, endsAt }),
      ]);
      if (result?.outcome === "confirmed") {
        setTitle("");
        setNote("");
        onDone();
      }
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That event could not be built. Nothing was sent.");
    }
  }

  async function ask() {
    const id = Math.floor(Date.now() / 1000);
    const chosen = options.map((option) => option.trim()).filter(Boolean);
    const poll = (await derivePollPda(guild.address, id)).address;
    const founderMember = (await deriveMemberPda(guild.founderPet)).address;
    setProblem(undefined);
    try {
      const result = await sender.act(`Ask “${question.trim()}”`, ({ owner, payer }) => [
        getCreatePollInstruction({ owner, payer, guild: guild.address, poll, founderMember, id, question, options: chosen, closesAt: id + Number(days) * 86_400 }),
      ]);
      if (result?.outcome === "confirmed") {
        setQuestion("");
        setOptions(["", "", "", ""]);
        onDone();
      }
    } catch (error) {
      setProblem(error instanceof Error ? error.message : "That poll could not be built. Nothing was sent.");
    }
  }

  return (
    <Stack gap={3}>
      <details className="pk-fold">
        <summary>
          <span className="title">Plan an event</span>
          <span className="caption pk-faint">Only you, the founder, see this</span>
        </summary>
        <Stack gap={3}>
          <fieldset className="pk-rituals">
            <legend className="label pk-faint">Start from a ritual</legend>
            <div className="pk-rituals__row">
              {RITUALS.map((ritual) => (
                <button
                  key={ritual.id}
                  type="button"
                  className="pk-ritual"
                  onClick={() => {
                    setTitle(ritual.title);
                    setNote(ritual.note);
                    setHours(ritual.hours);
                    setStart(nextRitualStart(new Date(), ritual.weekday, ritual.hour));
                  }}
                >
                  <span className="title">{ritual.name}</span>
                  <span className="caption pk-faint">{ritual.when}</span>
                </button>
              ))}
            </div>
            <p className="caption pk-faint">Fills the plan below. Nothing is sent until you choose Plan it.</p>
          </fieldset>
          <Field label="What it is" icon="star" placeholder="Sunday nap in the sun" maxLength={GATHERING_LIMITS.maxTitle} value={title} onChange={(e) => setTitle(e.target.value)} />
          <Field label="A line about it" icon="chat" placeholder="By the big window. Bring a blanket." maxLength={GATHERING_LIMITS.maxNote} value={note} onChange={(e) => setNote(e.target.value)} />
          <DateTimeField label="Starts" value={start} onChange={setStart} />
          <Choice label="Duration" value={hours} onPick={setHours} options={["1", "2", "3", "6", "24"].map((value) => ({ value, label: `${value} ${value === "1" ? "hour" : "hours"}` }))} />
          <div>
            <Button label="Plan it" tone="bloom" size="sm" icon="guild" disabled={sender.busy || waits || title.trim().length < 3 || !start} onClick={() => void plan()} />
          </div>
        </Stack>
      </details>
      <details className="pk-fold">
        <summary>
          <span className="title">Ask {guild.name} something</span>
          <span className="caption pk-faint">A poll, one answer per wallet</span>
        </summary>
        <Stack gap={3}>
          <Field label="The question" icon="vote" placeholder="Where should we nap next?" maxLength={GATHERING_LIMITS.maxQuestion} value={question} onChange={(e) => setQuestion(e.target.value)} />
          {options.map((option, i) => (
            <Field
              key={i}
              label={`Option ${i + 1}`}
              icon="check"
              placeholder={i < 2 ? `Option ${i + 1}` : "Optional"}
              maxLength={GATHERING_LIMITS.maxOption}
              value={option}
              onChange={(e) => setOptions(options.map((o, j) => (j === i ? e.target.value : o)))}
            />
          ))}
          <Choice label="Open for" value={days} onPick={setDays} options={[
            { value: "1", label: "A day" }, { value: "3", label: "Three days" }, { value: "7", label: "A week" },
          ]} />
          <div>
            <Button
              label="Ask it"
              tone="bloom"
              size="sm"
              icon="vote"
              disabled={sender.busy || waits || question.trim().length < 3 || options.filter((o) => o.trim()).length < 2}
              onClick={() => void ask()}
            />
          </div>
        </Stack>
      </details>
      {waits ? <p className="caption pk-faint">New events and polls wait until Pawket can cover their rent again.</p> : null}
      {problem ? (
        <Problem>
          {problem}
        </Problem>
      ) : null}
    </Stack>
  );
}
