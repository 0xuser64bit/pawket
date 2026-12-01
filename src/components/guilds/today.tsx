import { NavLink as Link } from "@/components/pk/nav-link";
import { ButtonLink, Chip, PetArt, type Feeling, type PetForm, type Temper } from "@/components/pk";

export interface TodayPet {
  address: string;
  name: string;
  look: { form: PetForm; temper: Temper; feeling: Feeling; wearing: string | null; seed: string };
  level: number;
}

/**
 * The guild's shared daily object: who has played today's round. It is a
 * presence strip, deliberately not a leaderboard: no score and no order by
 * merit. A round only shows that a pet was here.
 */
export function GuildToday({ guildName, played }: { guildName: string; played: TodayPet[] }) {
  return (
    <section className="pk-guild-today" aria-labelledby="pk-guild-today-title">
      <div className="pk-guild-today__head">
        <div>
          <h2 id="pk-guild-today-title" className="title">
            Today at {guildName}
          </h2>
          <p className="caption pk-faint">The same daily round, wherever each pet is.</p>
        </div>
        <div className="pk-guild-today__side">
          <Chip label={`${played.length} played`} tone="pool" icon="ball" />
          <ButtonLink label="Play today's round" href="/playground" icon="ball" tone="quiet" size="sm" transitionTypes={["nav-forward"]} />
        </div>
      </div>
      {played.length === 0 ? (
        <p className="body-sm pk-muted">No one has played today&apos;s round yet. The first one starts it.</p>
      ) : (
        <ul className="pk-guild-today__pets">
          {played.map((pet) => (
            <li key={pet.address}>
              <Link href={`/pet/${pet.address}`} className="pk-guild-today__pet" transitionTypes={["nav-forward"]}>
                <span className="pk-avatar" aria-hidden="true">
                  <PetArt {...pet.look} still />
                </span>
                <span className="pk-fill">
                  <span className="title">{pet.name}</span>
                  <span className="caption pk-faint">Level {pet.level} · played today</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <p className="caption pk-faint">
        Counted from each pet&apos;s own Passport when a round is recorded. A presence, never a score, and it changes
        nothing about a pet.
      </p>
    </section>
  );
}
