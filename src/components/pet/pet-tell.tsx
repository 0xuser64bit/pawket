import { Icon } from "@/components/pk";
import { tellFor, type CareEntry } from "@/lib/game/traits";
import type { PetPersonality } from "@/lib/game/enums";

/**
 * One quiet line about who a pet has become. It is drawn from the record,
 * never written to it, and says nothing at all while a pet is still new.
 */
export function PetTell({
  name,
  personality,
  careLog,
  className,
}: {
  name: string;
  personality: PetPersonality;
  careLog: readonly CareEntry[];
  className?: string;
}) {
  const line = tellFor({ name, personality, careLog });
  if (!line) return null;
  return (
    <p className={className ? `pk-tell ${className}` : "pk-tell"}>
      <span className="pk-tell__mark" aria-hidden="true">
        <Icon name="paw" size={13} />
      </span>
      <span>{line}</span>
    </p>
  );
}
