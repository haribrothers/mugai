import { Check } from "lucide-react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";

export interface StepsProps {
  /** Which step is now, counted from 0. The ones before it are behind you. */
  at: number;
  /** One or two words for each step, two to four of them. */
  names: readonly string[];
  className?: string;
}
/** Where somebody is in a short job with a fixed order. It only shows; the buttons below go back and on. */
export function Steps({ at, names, className }: StepsProps) {
  const words = useWords();
  return (
    <ol
      aria-label={words.steps.list}
      className={cn("mb-6 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-meta", className)}
    >
      {names.map((name, i) => (
        <li
          key={name}
          aria-current={i === at ? "step" : undefined}
          className={cn("flex items-center gap-2", i === at ? "font-semibold" : "text-muted-foreground")}
        >
          {i > 0 && <span className="h-px w-6 bg-border" aria-hidden="true" />}
          <span
            className={cn(
              "grid size-5 place-items-center rounded-full tabular-nums",
              i < at
                ? "bg-accent text-accent-foreground"
                : i === at
                  ? "bg-accent-subtle text-accent-text"
                  : "bg-muted",
            )}
          >
            {i < at ? <Check size={11} strokeWidth={3} role="img" aria-label={words.steps.done} /> : i + 1}
          </span>
          {name}
        </li>
      ))}
    </ol>
  );
}
