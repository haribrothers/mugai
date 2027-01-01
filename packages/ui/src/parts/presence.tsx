import { X } from "lucide-react";
import { type CSSProperties, useEffect, useRef } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { Avatar } from "#ui/avatar";

/** The paints a person can have. Never red, which is for danger. */
export const personTones = ["blue", "violet", "pink", "teal", "marigold"] as const;
export type PersonTone = (typeof personTones)[number];
export interface PresentPerson {
  id: string;
  /** The whole name, for the picture. */
  name: string;
  /** What everybody calls them. Only this is shown. */
  first: string;
  /** Their colour, the same on a page and on a canvas. */
  tone: PersonTone;
  src?: string;
}
const line = (tone: PersonTone) => `var(--cv-${tone}-line)`;

export interface PresenceProps {
  /** Who else belongs here. The first three are shown. */
  people: readonly PresentPerson[];
  /** Whether they are here right now. Otherwise their faces have no ring and can't be pressed. */
  live?: boolean;
  /** The id of who is typing. */
  writing?: string;
  /** The id of who is followed. */
  follow?: string;
  /** Runs with the id of the person to follow, or with nothing to stop. */
  onFollow?: (id?: string) => void;
}
/** Who else is here. Press a face to see what they see. */
export function Presence({ people, live, writing, follow, onFollow }: PresenceProps) {
  const words = useWords().presence;
  const shown = people.slice(0, 3);
  const writer = people.find((p) => p.id === writing);
  if (!live)
    return (
      <span className="mr-2 flex gap-1 max-md:hidden">
        {shown.map((p) => (
          <Avatar key={p.id} name={p.name} src={p.src} size="sm" />
        ))}
      </span>
    );
  return (
    <span className="mr-2 flex items-center gap-2">
      <span role="status" className="text-meta text-muted-foreground max-md:sr-only">
        {writer && (
          <span className="mg-fade flex items-center gap-1.5">
            {words.writing(writer.first)}
            <span className="breathe" style={{ "--dot": "4px" } as CSSProperties} aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
          </span>
        )}
      </span>
      {shown.map((p) => {
        const on = p.id === follow;
        return (
          <button
            key={p.id}
            type="button"
            aria-pressed={on}
            title={on ? words.stop : words.sees(p.first)}
            onClick={() => onFollow?.(on ? undefined : p.id)}
            className="reach grid rounded-full p-0.5 transition-transform duration-fast hover:scale-105"
            style={{ boxShadow: `0 0 0 ${on ? 3 : 2}px ${line(p.tone)}` }}
          >
            <span className="sr-only">{words.follow(p.first)}</span>
            <span aria-hidden="true" className="grid">
              <Avatar name={p.name} src={p.src} size="sm" />
            </span>
          </button>
        );
      })}
    </span>
  );
}

export interface FollowingProps {
  /** Who is followed. Nothing shows without somebody. */
  person?: PresentPerson;
  onStop: () => void;
  /** Leaves room for the tools along the bottom of a canvas. */
  above?: boolean;
}
/** A frame around the page while somebody's view is followed. Escape ends it. Its parent has to be positioned. */
export function Following({ person, onStop, above }: FollowingProps) {
  const words = useWords().presence;
  const stop = useRef(onStop);
  stop.current = onStop;
  const on = Boolean(person);
  useEffect(() => {
    if (!on) return;
    const key = (e: KeyboardEvent) => e.key === "Escape" && !e.defaultPrevented && stop.current();
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, [on]);
  if (!person) return null;
  return (
    <div
      className="mg-fade pointer-events-none absolute inset-0 z-20 rounded-[inherit]"
      style={{ boxShadow: `inset 0 0 0 2px ${line(person.tone)}` }}
    >
      <button
        type="button"
        onClick={onStop}
        data-float=""
        className={cn(
          "pointer-events-auto absolute left-1/2 flex h-9 -translate-x-1/2 items-center gap-2 look-float rounded-full border-0 pr-2.5 pl-3 font-medium whitespace-nowrap pointer-coarse:h-touch-min",
          above ? "bottom-16" : "bottom-4",
        )}
      >
        <span className="size-2.5 rounded-full" style={{ background: line(person.tone) }} />
        {words.following(person.first)}
        <X size={15} className="text-muted-foreground" aria-hidden="true" />
        <span className="sr-only">{words.stop}</span>
      </button>
    </div>
  );
}

/** Where somebody else's cursor stands in a line of text. It isn't read out: the sentence about writing is. */
export function PersonCursor({ person }: { person: PresentPerson }) {
  return (
    <span
      className="other"
      aria-hidden="true"
      style={
        {
          "--who": line(person.tone),
          "--who-ink": `var(--cv-${person.tone}-ink)`,
          "--who-paint": `var(--cv-${person.tone})`,
        } as CSSProperties
      }
    >
      <span>{person.first}</span>
    </span>
  );
}
