import type { ReactNode } from "react";
import { cn } from "#lib/utils";
import { useWords } from "#lib/words";
import { paint } from "./state-mark";

const tones = {
  grey: "bg-muted text-muted-foreground",
  green: "bg-accent-subtle text-accent-text",
  marigold: "bg-marigold-subtle text-marigold-text",
  red: "bg-danger-subtle text-danger-text",
} as const;

export interface PillProps {
  /** Default: "grey". */
  tone?: keyof typeof tones;
  /** The words, with a 12px icon before them where something needs attention. */
  children: ReactNode;
}
export function Pill({ tone = "grey", children }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex h-[22px] shrink-0 items-center gap-1.5 rounded-full px-2 text-meta whitespace-nowrap",
        tones[tone],
      )}
    >
      {children}
    </span>
  );
}

/** Says that something is made up, once, where it matters. */
export function Sample({ children }: { children?: ReactNode }) {
  const words = useWords();
  return (
    <span className="inline-flex h-5 shrink-0 items-center rounded-full bg-muted px-2 text-tiny text-muted-foreground">
      {children ?? words.sample}
    </span>
  );
}

export interface LabelPillProps {
  /** The label's name. */
  name: string;
  /** One of the paints. Default: "grey". */
  color?: string;
}
/** A label of an issue. */
export function LabelPill({ name, color = "grey" }: LabelPillProps) {
  return (
    <span className="inline-flex h-5 shrink-0 items-center gap-1.5 rounded-full border border-border px-2 text-tiny text-muted-foreground">
      <span className="size-1.5 rounded-full" style={{ background: paint(color) }} />
      {name}
    </span>
  );
}
