import { Mark, PawGlyph } from "@/components/pk";

const PRINTS = ["first", "second", "third", "fourth", "fifth"] as const;

export function Postmark() {
  return (
    <div className="pk-postmark" aria-hidden="true">
      <svg className="pk-postmark__ring" viewBox="0 0 120 120" fill="none">
        <defs>
          <path id="pk-postmark-top" d="M12 60a48 48 0 0 1 96 0" />
          <path id="pk-postmark-bottom" d="M12 60a48 48 0 0 0 96 0" />
        </defs>
        <circle cx="60" cy="60" r="56" />
        <circle cx="60" cy="60" r="38" />
        <text className="pk-postmark__words">
          <textPath href="#pk-postmark-top" startOffset="50%" textAnchor="middle">
            PAWKET
          </textPath>
        </text>
        <text className="pk-postmark__words">
          <textPath href="#pk-postmark-bottom" startOffset="50%" textAnchor="middle">
            FROM THE ROOM
          </textPath>
        </text>
      </svg>
      <span className="pk-postmark__paw">
        <PawGlyph size={36} fill="currentColor" ink="currentColor" />
      </span>
      <svg className="pk-postmark__waves" viewBox="0 0 96 32" fill="none">
        <g stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" opacity="0.6">
          <path d="M2 8c7-5 14-5 21 0s14 5 21 0 14-5 21 0 14 5 21 0" />
          <path d="M2 16c7-5 14-5 21 0s14 5 21 0 14-5 21 0 14 5 21 0" />
          <path d="M2 24c7-5 14-5 21 0s14 5 21 0 14-5 21 0 14 5 21 0" />
        </g>
      </svg>
    </div>
  );
}

export function PawTrail() {
  return (
    <span className="pk-postcard__trail" aria-hidden="true">
      {PRINTS.map((print) => (
        <span key={print} className="pk-postcard__print">
          <PawGlyph size={39} fill="currentColor" ink="currentColor" />
        </span>
      ))}
    </span>
  );
}

export function PostcardSign() {
  return (
    <div className="pk-postcard__sign">
      <PawTrail />
      <Mark href="/" size={24} type={16} className="pk-postcard__mark" />
    </div>
  );
}
