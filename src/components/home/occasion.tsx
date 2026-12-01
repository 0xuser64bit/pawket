import { Button, Icon } from "@/components/pk";
import type { Occasion } from "@/lib/game/occasion";

/**
 * The card that marks a day which comes around: a month, a hundred days, a
 * year. It is derived from the adoption date and grants nothing.
 */
export function OccasionCard({ occasion, onHeart }: { occasion: Occasion; onHeart: () => void }) {
  return (
    <section className="pk-occasion" aria-labelledby="pk-occasion-title">
      <span className="pk-occasion__seal" aria-hidden="true">
        <Icon name="heart" size={20} />
      </span>
      <div className="pk-occasion__words">
        <p className="label pk-occasion__kicker">A day that comes around</p>
        <h2 id="pk-occasion-title" className="title">
          {occasion.label}
        </h2>
        <p className="body-sm pk-muted">{occasion.line}</p>
      </div>
      <Button label="Make a heart" icon="heart" tone="quiet" size="sm" onClick={onHeart} />
    </section>
  );
}
